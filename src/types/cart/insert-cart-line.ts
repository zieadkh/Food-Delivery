export interface InsertCartLineData {
  cartId: number;
  restaurantId: number;
  itemId: number;
  quantity: number;
  price: string;
  totalPrice: string;
}
