'use client';

import { useCartStore } from '@/lib/store/cart-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Minus, Plus, Trash2, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { formatPrice, toNumber } from '@/lib/utils/format';

export function Cart() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, getTotalPrice, clearCart } = useCartStore();
  const { user, isAuthenticated } = useAuthStore();

  const totalPrice = getTotalPrice();
  const isLoggedIn = isAuthenticated();

  const handleCheckout = () => {
    if (!isLoggedIn) {
      router.push('/checkout');
    } else {
      router.push('/checkout');
    }
  };

  if (items.length === 0) {
    return (
      <Card className="border-dashed">
        <CardHeader className="text-center py-12">
          <div className="mx-auto w-24 h-24 rounded-full bg-muted flex items-center justify-center mb-4">
            <ShoppingCart className="h-12 w-12 text-muted-foreground" />
          </div>
          <CardTitle className="text-2xl mb-2">Your cart is empty</CardTitle>
          <CardDescription className="text-base">
            Start adding items to your cart to see them here
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => router.push('/')} className="w-full" size="lg">
            Continue Shopping
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Shopping Cart</CardTitle>
          <CardDescription>{items.length} item(s) in your cart</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item, index) => (
            <div 
              key={item.product.id} 
              className="space-y-4 animate-in fade-in slide-in-from-right duration-300"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex-1 min-w-0 w-full sm:w-auto">
                  <h3 className="font-semibold text-lg">{item.product.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    ${formatPrice(item.product.price)} each
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="flex items-center gap-2 border rounded-md">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        updateQuantity(item.product.id, item.quantity - 1);
                        toast.info('Quantity updated');
                      }}
                      disabled={item.quantity <= 1}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-10 text-center font-semibold">{item.quantity}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        if (item.quantity >= toNumber(item.product.stock)) {
                          toast.error(`Only ${item.product.stock} items available`);
                          return;
                        }
                        updateQuantity(item.product.id, item.quantity + 1);
                        toast.info('Quantity updated');
                      }}
                      disabled={item.quantity >= toNumber(item.product.stock)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="w-28 text-right">
                    <div className="font-bold text-lg">${formatPrice(toNumber(item.product.price) * item.quantity)}</div>
                    <div className="text-xs text-muted-foreground">
                      ${formatPrice(item.product.price)} × {item.quantity}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => {
                      removeItem(item.product.id);
                      toast.success(`${item.product.name} removed from cart`);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {index < items.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal ({items.length} {items.length === 1 ? 'item' : 'items'})</span>
              <span>${formatPrice(totalPrice)}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Shipping</span>
              <span className="text-green-600">Free</span>
            </div>
          </div>
          <Separator />
          <div className="flex justify-between items-baseline">
            <span className="text-lg font-semibold">Total</span>
            <span className="text-2xl font-bold text-primary">${formatPrice(totalPrice)}</span>
          </div>
          <Button
            onClick={handleCheckout}
            className="w-full mt-4"
            size="lg"
            variant={isLoggedIn ? 'default' : 'default'}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {isLoggedIn ? 'Proceed to Checkout' : 'Login to Checkout'}
          </Button>
          {!isLoggedIn && (
            <p className="text-xs text-center text-muted-foreground">
              You'll need to login or create an account to complete your purchase
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

