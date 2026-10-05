import type { EntityManager } from 'typeorm';
import { AppError, CART_ERRORS } from '../errors';
import { Cart, CartItem, Item } from '../models';
import { cartRepository } from '../repositories/cart.repository';
import { CartItemResponse, CheckoutCartItem } from '../types/cart';

export class CartService {
  async getCartByGuestToken(guestToken: string): Promise<Cart | null> {
    return cartRepository.findByGuestToken(guestToken);
  }

  async createCartForGuest(guestToken: string): Promise<Cart> {
    return cartRepository.insertGuestCart(guestToken);
  }

  async addItem(cartId: string, itemId: string, quantity: number): Promise<CartItem> {
    const numericCartId = Number(cartId);
    const numericItemId = Number(itemId);
    const targetItem = await this.getItemOrFail(numericItemId);
    const existingCartItems = await cartRepository.findLinesByCartId(numericCartId);

    this.assertSameRestaurant(existingCartItems, targetItem.restaurantId);

    return this.addOrIncrementLine(numericCartId, targetItem, existingCartItems, quantity);
  }

  async removeItem(guestToken: string, itemId: number): Promise<{ cart: Cart; items: CartItemResponse[] }> {
    const { cart, cartItem } = await this.getCartByGuestTokenWithItem(guestToken, itemId);

    await this.updateCartItemQuantity(cartItem.cartItemId, cartItem.price, 0);

    const items = await this.getCartItems(cart.cartId);
    return { cart, items };
  }

  async clearCart(guestToken: string): Promise<{ items: any[]; subtotal: number }> {
    const cart = await this.getCartByGuestToken(guestToken);
    if (!cart) {
      return { items: [], subtotal: 0 };
    }
    await cartRepository.clearCart(cart.cartId);
    return { items: [], subtotal: 0 };
  }

  async editItem(
    guestToken: string,
    itemId: number,
    quantity: number,
  ): Promise<{ cart: Cart; items: CartItemResponse[] }> {
    const { cart, cartItem } = await this.getCartByGuestTokenWithItem(guestToken, itemId);

    await this.updateCartItemQuantity(cartItem.cartItemId, cartItem.price, quantity);

    const items = await this.getCartItems(cart.cartId);
    return { cart, items };
  }

  async viewCart(guestToken?: string): Promise<{ cart: Cart; items: CartItemResponse[] } | null> {
    if (!guestToken) {
      return null;
    }

    const cart = await cartRepository.findByGuestToken(guestToken);

    if (!cart) {
      throw AppError.notFound(CART_ERRORS.CART_NOT_FOUND);
    }

    const items = await this.getCartItems(cart.cartId);
    return { cart, items };
  }

  async getCartWithItemsByCustomerId(
    customerId: number,
    manager?: EntityManager,
  ): Promise<{ cart: Cart; items: CheckoutCartItem[] } | null> {
    return cartRepository.getCartWithItemsByCustomerId(customerId, manager);
  }

  async clearCartLines(cartId: number, manager: EntityManager): Promise<void> {
    await cartRepository.clearCart(cartId, manager);
  }

  private async getItemOrFail(itemId: number): Promise<Item> {
    const item = await cartRepository.findItemById(itemId);
    if (!item) {
      throw AppError.notFound(CART_ERRORS.ITEM_NOT_FOUND);
    }

    return item;
  }

  private assertSameRestaurant(existingCartItems: CartItem[], restaurantId: number): void {
    if (existingCartItems.length === 0) {
      return;
    }

    if (existingCartItems[0].restaurantId !== restaurantId) {
      throw AppError.conflict(CART_ERRORS.DIFFERENT_RESTAURANT);
    }
  }

  private async addOrIncrementLine(
    cartId: number,
    targetItem: Item,
    existingCartItems: CartItem[],
    quantity: number,
  ): Promise<CartItem> {
    const existingCartItem = existingCartItems.find(
      (cartItem) => Number(cartItem.itemId) === targetItem.itemId,
    );

    if (existingCartItem) {
      existingCartItem.quantity += quantity;
      existingCartItem.totalPrice = (Number(existingCartItem.price) * existingCartItem.quantity).toFixed(2);
      return cartRepository.saveLine(existingCartItem);
    }

    return cartRepository.insertLine({
      cartId,
      restaurantId: targetItem.restaurantId,
      itemId: targetItem.itemId,
      quantity,
      price: targetItem.price,
      totalPrice: (Number(targetItem.price) * quantity).toFixed(2),
    });
  }

  private async getCartByGuestTokenWithItem(
    guestToken: string,
    itemId: number,
  ): Promise<{ cart: Cart; cartItem: CartItem }> {
    const cart = await cartRepository.getCartByGuestTokenWithItems(guestToken, itemId);

    if (!cart) {
      throw AppError.notFound(CART_ERRORS.CART_NOT_FOUND);
    }

    const cartItem = cart.cartItems[0];

    if (!cartItem) {
      throw AppError.notFound(CART_ERRORS.ITEM_NOT_IN_CART);
    }

    return { cart, cartItem };
  }

  private async updateCartItemQuantity(
    cartItemId: number,
    price: string,
    quantity: number,
  ): Promise<void> {
    if (quantity === 0) {
      await cartRepository.removeItem(cartItemId);
      return;
    }

    await cartRepository.updateItemQuantity(cartItemId, price, quantity);
  }

  private async getCartItems(cartId: number): Promise<CartItemResponse[]> {
    return cartRepository.getCartItems(cartId);
  }
}

export const cartService = new CartService();
