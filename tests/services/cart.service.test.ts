import assert from 'node:assert/strict';
import { before, beforeEach, describe, it, mock } from 'node:test';
import { AppError, CART_ERRORS } from '../../src/errors';
import type { CartService } from '../../src/services/cart.service';

const findItemById = mock.fn();
const findLinesByCartId = mock.fn();
const insertLine = mock.fn();
const saveLine = mock.fn();

mock.module('../../src/repositories/cart.repository.ts', {
  namedExports: {
    cartRepository: {
      findItemById,
      findLinesByCartId,
      insertLine,
      saveLine,
    },
  },
});

let service: CartService;

before(async () => {
  const { CartService } = await import('../../src/services/cart.service.ts');
  service = new CartService();
});

const item = { itemId: 10, restaurantId: 7, price: '8.50', name: 'Burger' };

const assertAppError = (statusCode: number, message: string) => (error: unknown) => {
  assert.ok(error instanceof AppError);
  assert.equal(error.statusCode, statusCode);
  assert.equal(error.message, message);
  return true;
};

describe('CartService addItem', () => {
  beforeEach(() => {
    findItemById.mock.resetCalls();
    findLinesByCartId.mock.resetCalls();
    insertLine.mock.resetCalls();
    saveLine.mock.resetCalls();
  });

  it('inserts a new line with quantity, price and totalPrice', async () => {
    findItemById.mock.mockImplementation(async () => item);
    findLinesByCartId.mock.mockImplementation(async () => []);
    insertLine.mock.mockImplementation(async (data: unknown) => data);

    const result = await service.addItem('1', '10', 3);

    assert.deepEqual(insertLine.mock.calls[0].arguments[0], {
      cartId: 1,
      restaurantId: 7,
      itemId: 10,
      quantity: 3,
      price: '8.50',
      totalPrice: '25.50',
    });
    assert.equal(result.quantity, 3);
  });

  it('increments quantity by the requested amount when the item is already in the cart', async () => {
    findItemById.mock.mockImplementation(async () => item);
    findLinesByCartId.mock.mockImplementation(async () => [
      { cartItemId: 5, itemId: 10, restaurantId: 7, quantity: 2, price: '8.50', totalPrice: '17.00' },
    ]);
    saveLine.mock.mockImplementation(async (line: unknown) => line);

    const result = await service.addItem('1', '10', 3);

    assert.equal(result.quantity, 5);
    assert.equal(result.totalPrice, '42.50');
    assert.equal(saveLine.mock.calls.length, 1);
    assert.equal(insertLine.mock.calls.length, 0);
  });

  it('returns 409 when the cart has items from another restaurant', async () => {
    findItemById.mock.mockImplementation(async () => item);
    findLinesByCartId.mock.mockImplementation(async () => [
      { cartItemId: 5, itemId: 11, restaurantId: 8, quantity: 1, price: '5.00', totalPrice: '5.00' },
    ]);

    await assert.rejects(
      () => service.addItem('1', '10', 1),
      assertAppError(409, CART_ERRORS.DIFFERENT_RESTAURANT),
    );
    assert.equal(insertLine.mock.calls.length, 0);
  });

  it('returns 404 when the item does not exist', async () => {
    findItemById.mock.mockImplementation(async () => null);

    await assert.rejects(
      () => service.addItem('1', '99', 1),
      assertAppError(404, CART_ERRORS.ITEM_NOT_FOUND),
    );
  });
});
