import { Request, Router } from 'express';
import { cartController } from '../controllers';
import { registry } from '../docs/registry';
import {
  AddCartItemDto,
  AddCartItemResponseDto,
  CartResponseDto,
  ClearCartResponseDto,
  EditCartItemDto,
  EditCartItemParamsDto,
  ErrorResponseDto,
  GuestCartHeadersDto,
  GuestCartTokenOpenApiHeaders,
  OptionalGuestCartHeadersDto,
  OptionalGuestCartTokenOpenApiHeaders,
  GUEST_CART_TOKEN_HEADER,
  successResponse,
} from '../dtos';
import { validateRequest } from '../middlewares';

const mapGuestToken = (req: Request) => ({
  guestToken: req.header(GUEST_CART_TOKEN_HEADER),
});

const mapOptionalGuestToken = (req: Request) => {
  const guestToken = req.header(GUEST_CART_TOKEN_HEADER);
  return guestToken === undefined ? {} : { guestToken };
};

const cartRoutes = Router();

registry.registerPath({
  method: 'get',
  path: '/cart',
  tags: ['Cart'],
  summary: 'View cart',
  description: 'Returns the guest cart for the given token. Missing or unknown carts return 404.',
  request: {
    headers: GuestCartTokenOpenApiHeaders,
  },
  responses: {
    200: {
      description: 'Cart contents',
      content: { 'application/json': { schema: successResponse(CartResponseDto) } },
    },
    400: {
      description: 'Missing or invalid guest token',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
    404: {
      description: 'Cart not found',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
  },
});

cartRoutes.get(
  '/',
  validateRequest({ headers: GuestCartHeadersDto }, mapGuestToken),
  cartController.viewCart,
);

registry.registerPath({
  method: 'post',
  path: '/cart/items',
  tags: ['Cart'],
  summary: 'Add item to cart',
  request: {
    headers: OptionalGuestCartTokenOpenApiHeaders,
    body: {
      required: true,
      content: { 'application/json': { schema: AddCartItemDto } },
    },
  },
  responses: {
    200: {
      description: 'Item added',
      content: { 'application/json': { schema: successResponse(AddCartItemResponseDto) } },
    },
    400: {
      description: 'Invalid request',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
    404: {
      description: 'Item not found',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
    409: {
      description: 'Cart contains items from another restaurant',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
  },
});

cartRoutes.post(
  '/items',
  validateRequest({ body: AddCartItemDto, headers: OptionalGuestCartHeadersDto }, mapOptionalGuestToken),
  cartController.addItem,
);

registry.registerPath({
  method: 'patch',
  path: '/cart/items/{itemId}',
  tags: ['Cart'],
  summary: 'Edit cart item',
  request: {
    params: EditCartItemParamsDto,
    headers: GuestCartTokenOpenApiHeaders,
    body: {
      required: true,
      content: { 'application/json': { schema: EditCartItemDto } },
    },
  },
  responses: {
    200: {
      description: 'Cart item updated',
      content: { 'application/json': { schema: successResponse(CartResponseDto) } },
    },
    400: {
      description: 'Invalid request',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
    404: {
      description: 'Cart or item not found',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
  },
});

cartRoutes.patch(
  '/items/:itemId',
  validateRequest(
    {
      params: EditCartItemParamsDto,
      body: EditCartItemDto,
      headers: GuestCartHeadersDto,
    },
    mapGuestToken,
  ),
  cartController.editItem,
);

registry.registerPath({
  method: 'delete',
  path: '/cart/items/{itemId}',
  tags: ['Cart'],
  summary: 'Remove cart item',
  request: {
    params: EditCartItemParamsDto,
    headers: GuestCartTokenOpenApiHeaders,
  },
  responses: {
    200: {
      description: 'Cart item removed',
      content: { 'application/json': { schema: successResponse(CartResponseDto) } },
    },
    400: {
      description: 'Invalid request',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
    404: {
      description: 'Cart or item not found',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
  },
});

cartRoutes.delete(
  '/items/:itemId',
  validateRequest(
    {
      params: EditCartItemParamsDto,
      headers: GuestCartHeadersDto,
    },
    mapGuestToken,
  ),
  cartController.removeItem,
);

registry.registerPath({
  method: 'delete',
  path: '/cart',
  tags: ['Cart'],
  summary: 'Clear cart',
  request: {
    headers: OptionalGuestCartTokenOpenApiHeaders,
  },
  responses: {
    200: {
      description: 'Cart cleared',
      content: { 'application/json': { schema: successResponse(ClearCartResponseDto) } },
    },
    400: {
      description: 'Invalid guest token',
      content: { 'application/json': { schema: ErrorResponseDto } },
    },
  },
});

cartRoutes.delete(
  '/',
  validateRequest({ headers: OptionalGuestCartHeadersDto }, mapOptionalGuestToken),
  cartController.clearCart,
);

export { cartRoutes };
