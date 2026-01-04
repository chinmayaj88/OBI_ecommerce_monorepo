'use client';

import { useEffect, useState, useCallback } from 'react';
import { Product, PaginatedProductsResponse } from '@/lib/api';
import { api } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Search, ArrowUpDown, X, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type SortOption = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'stock-asc' | 'stock-desc' | 'newest' | 'oldest';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [pagination, setPagination] = useState<{
    total: number;
    totalPages: number;
    page: number;
    limit: number;
  } | null>(null);

  const getBackendSortParams = (sort: SortOption) => {
    switch (sort) {
      case 'name-asc':
        return { sortBy: 'name' as const, sortOrder: 'asc' as const };
      case 'name-desc':
        return { sortBy: 'name' as const, sortOrder: 'desc' as const };
      case 'price-asc':
        return { sortBy: 'price' as const, sortOrder: 'asc' as const };
      case 'price-desc':
        return { sortBy: 'price' as const, sortOrder: 'desc' as const };
      case 'stock-asc':
        return { sortBy: 'stock' as const, sortOrder: 'asc' as const };
      case 'stock-desc':
        return { sortBy: 'stock' as const, sortOrder: 'desc' as const };
      case 'newest':
        return { sortBy: 'createdAt' as const, sortOrder: 'desc' as const };
      case 'oldest':
        return { sortBy: 'createdAt' as const, sortOrder: 'asc' as const };
      default:
        return { sortBy: 'createdAt' as const, sortOrder: 'desc' as const };
    }
  };

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const sortParams = getBackendSortParams(sortOption);
      const response = await api.getProducts({
        search: searchQuery.trim() || undefined,
        ...sortParams,
        page: currentPage,
        limit: itemsPerPage,
      });

      if (response && typeof response === 'object' && 'data' in response) {
        const paginatedResponse = response as PaginatedProductsResponse;
        setProducts(paginatedResponse.data);
        setPagination({
          total: paginatedResponse.total,
          totalPages: paginatedResponse.totalPages,
          page: paginatedResponse.page,
          limit: paginatedResponse.limit,
        });
      } else {
        const productsArray = response as Product[];
        setProducts(productsArray);
        setPagination({
          total: productsArray.length,
          totalPages: 1,
          page: 1,
          limit: productsArray.length,
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load products');
      setProducts([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortOption, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortOption, itemsPerPage]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchProducts();
    }, searchQuery ? 500 : 0);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, sortOption, currentPage, itemsPerPage, fetchProducts]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value));
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const getSortLabel = () => {
    switch (sortOption) {
      case 'name-asc':
        return 'Name (A-Z)';
      case 'name-desc':
        return 'Name (Z-A)';
      case 'price-asc':
        return 'Price (Low to High)';
      case 'price-desc':
        return 'Price (High to Low)';
      case 'stock-asc':
        return 'Stock (Low to High)';
      case 'stock-desc':
        return 'Stock (High to Low)';
      case 'newest':
        return 'Newest First';
      case 'oldest':
        return 'Oldest First';
      default:
        return 'Sort by...';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading products...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4 pb-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          Welcome to Our Store
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Discover amazing products at great prices. Add items to your cart and checkout when ready!
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search products by name or description..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  fetchProducts();
                }
              }}
              className="pl-10 pr-10 h-11"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
                onClick={() => handleSearchChange('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto h-11">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                {getSortLabel()}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('newest')}>
                Newest First
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('oldest')}>
                Oldest First
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('name-asc')}>
                Name (A-Z)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('name-desc')}>
                Name (Z-A)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('price-asc')}>
                Price (Low to High)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('price-desc')}>
                Price (High to Low)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSortOption('stock-asc')}>
                Stock (Low to High)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortOption('stock-desc')}>
                Stock (High to Low)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="itemsPerPage" className="text-sm text-muted-foreground">
              Items per page:
            </label>
            <select
              id="itemsPerPage"
              value={itemsPerPage}
              onChange={(e) => handleItemsPerPageChange(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="8">8</option>
              <option value="12">12</option>
              <option value="16">16</option>
              <option value="24">24</option>
              <option value="32">32</option>
            </select>
          </div>
        </div>
      </div>

      {!loading && pagination && (
        <div className="text-sm text-muted-foreground">
          <span>
            Showing {((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, pagination.total)} of {pagination.total} products
            {searchQuery && ` matching "${searchQuery}"`}
          </span>
        </div>
      )}

      {!loading && products.length === 0 && !error ? (
        <Card className="border-dashed">
          <CardHeader className="text-center py-12">
            <CardTitle className="text-2xl mb-2">
              {searchQuery ? 'No Products Found' : 'No Products Available'}
            </CardTitle>
            <CardDescription className="text-base">
              {searchQuery
                ? `No products match "${searchQuery}". Try a different search term.`
                : 'Check back later for new products'}
            </CardDescription>
            {searchQuery && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => handleSearchChange('')}
              >
                Clear Search
              </Button>
            )}
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product, index) => (
              <div
                key={product.id}
                className="animate-in fade-in slide-in-from-bottom duration-500"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t">
              <div className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1 || loading}
                  className="gap-1"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => {
                    if (
                      page === 1 ||
                      page === pagination.totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handlePageChange(page)}
                          disabled={loading}
                          className="min-w-[2.5rem]"
                        >
                          {page}
                        </Button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return <span key={page} className="px-2 text-muted-foreground">...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === pagination.totalPages || loading}
                  className="gap-1"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
