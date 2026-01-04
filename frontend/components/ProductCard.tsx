'use client';

import { useState } from 'react';
import { Product } from '@/lib/api';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Package, Check, Loader2 } from 'lucide-react';
import { useCartStore } from '@/lib/store/cart-store';
import { toast } from 'sonner';
import { formatPrice, toNumber } from '@/lib/utils/format';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const [isAdding, setIsAdding] = useState(false);
  const price = toNumber(product.price);
  const stock = toNumber(product.stock);
  const isOutOfStock = stock === 0;

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      toast.error('Product is out of stock');
      return;
    }
    
    setIsAdding(true);
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const normalizedProduct = {
      ...product,
      price,
      stock,
    };
    addItem(normalizedProduct, 1);
    toast.success(`${product.name} added to cart!`, {
      description: 'View your cart to checkout',
      action: {
        label: 'View Cart',
        onClick: () => window.location.href = '/cart',
      },
    });
    setIsAdding(false);
  };

  return (
    <Card className="flex flex-col h-full transition-all duration-300 hover:shadow-lg hover:border-primary/50 group">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <CardTitle className="text-lg font-semibold leading-tight group-hover:text-primary transition-colors">
            {product.name}
          </CardTitle>
          <Badge 
            variant={isOutOfStock ? 'destructive' : stock < 5 ? 'secondary' : 'default'}
            className="shrink-0"
          >
            {isOutOfStock ? 'Out of Stock' : stock < 5 ? `Only ${stock}` : `${stock} left`}
          </Badge>
        </div>
        <CardDescription className="line-clamp-2 text-sm leading-relaxed">
          {product.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-end pb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <Package className="h-4 w-4" />
          <span>In Stock: {stock}</span>
        </div>
        <div className="text-3xl font-bold text-primary mb-4">
          ${formatPrice(price)}
        </div>
      </CardContent>
      <CardFooter className="pt-0 pb-4">
        <Button
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAdding}
          size="default"
          className="w-full transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          {isAdding ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Adding...
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4 mr-2" />
              Add to Cart
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

