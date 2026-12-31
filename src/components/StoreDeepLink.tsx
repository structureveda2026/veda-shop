import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { MOCK_PRODUCTS } from '../data/products';

/**
 * The main website (vedastructure.com) links here with /products/<handle>?add=1 or ?wishlist=1, because the cart and
 * wishlist belong to this domain. The action runs once and the parameter is removed, so a refresh does not repeat it.
 */
export const StoreDeepLink = () => {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const handled = useRef('');

  useEffect(() => {
    const params = new URLSearchParams(search);
    const add = params.get('add') === '1';
    const wish = params.get('wishlist') === '1';
    const slug = pathname.match(/^\/products\/([^/]+)\/?$/)?.[1];
    if (!slug || (!add && !wish) || handled.current === pathname + search) return;
    handled.current = pathname + search;

    const product = MOCK_PRODUCTS.find((p) => p.slug === decodeURIComponent(slug));
    if (product && add && product.stock > 0) addToCart(product, 1);
    if (product && wish && !isInWishlist(product.id)) toggleWishlist(product);

    params.delete('add');
    params.delete('wishlist');
    const rest = params.toString();
    navigate({ pathname, search: rest ? `?${rest}` : '' }, { replace: true });
  }, [pathname, search, addToCart, isInWishlist, toggleWishlist, navigate]);

  return null;
};