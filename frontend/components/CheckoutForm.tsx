'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/lib/store/cart-store';
import { useAuthStore } from '@/lib/store/auth-store';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Loader2, ShoppingBag } from 'lucide-react';
import { formatPrice, toNumber } from '@/lib/utils/format';

export function CheckoutForm() {
  const router = useRouter();
  const { items, getTotalPrice, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const totalPrice = getTotalPrice();

  const handlePlaceOrder = async () => {
    if (!user || items.length === 0) {
      toast.error('Invalid order');
      return;
    }

    setLoading(true);

    try {
      const orderPromises = items.map((item) =>
        api.createOrder({
          customerId: user.id,
          productId: item.product.id,
          quantity: item.quantity,
        })
      );

      await Promise.all(orderPromises);
      
      clearCart();
      toast.success('Order placed successfully!');
      router.push(`/orders/${user.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <CardDescription>{items.length} item(s) in your order</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item) => (
            <div key={item.product.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold">{item.product.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Quantity: {item.quantity} × ${formatPrice(item.product.price)}
                  </p>
                </div>
                <div className="font-semibold">
                  ${formatPrice(toNumber(item.product.price) * item.quantity)}
                </div>
              </div>
              <Separator />
            </div>
          ))}
          <div className="flex justify-between font-bold text-lg pt-4">
            <span>Total</span>
            <span>${formatPrice(totalPrice)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shipping Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm">
            <span className="font-semibold">Name:</span> {user?.firstName} {user?.lastName}
          </p>
          <p className="text-sm">
            <span className="font-semibold">Email:</span> {user?.email}
          </p>
          {user?.phone && (
            <p className="text-sm">
              <span className="font-semibold">Phone:</span> {user.phone}
            </p>
          )}
          {user?.address && (
            <p className="text-sm">
              <span className="font-semibold">Address:</span> {user.address}
            </p>
          )}
        </CardContent>
      </Card>

      <Button
        onClick={handlePlaceOrder}
        className="w-full"
        size="lg"
        disabled={loading || items.length === 0}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Placing Order...
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4 mr-2" />
            Place Order
          </>
        )}
      </Button>
    </div>
  );
}

