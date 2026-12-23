import React, { useState } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronLeft, ChevronRight, Search, Plus, ArrowUpDown, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: any) => React.ReactNode;
}

interface AdminDataTableProps {
  columns: Column[];
  data: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onSearch: (query: string) => void;
  onSort: (key: string) => void;
  onAdd: () => void;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
  title: string;
}

export default function AdminDataTable({
  columns,
  data,
  pagination,
  isLoading,
  onPageChange,
  onSearch,
  onSort,
  onAdd,
  onEdit,
  onDelete,
  title
}: AdminDataTableProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{title}</h2>
        <Button onClick={onAdd} className="bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300 gap-2">
          <Plus className="h-4 w-4" />
          Add New
        </Button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-2 shadow-[3px_3px_0_rgb(23_19_10/0.06)] focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/40 dark:border-white/10 dark:bg-[#14120e] dark:shadow-[3px_3px_0_rgb(255_176_32/0.14)]">
        <Search className="ml-2 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <Input 
          placeholder="Search..." 
          value={searchQuery}
          onChange={handleSearch}
          className="border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
      </div>

      <Card>
        <CardContent className="p-0">
            {isLoading ? (
                <div className="p-12 text-center text-sm font-medium text-zinc-500 dark:text-zinc-400" role="status">Loading data...</div>
            ) : data.length === 0 ? (
                <div className="p-12 text-center text-sm font-medium text-zinc-500 dark:text-zinc-400">No records found.</div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {columns.map((col) => (
                                    <TableHead 
                                        key={col.key} 
                                        className={col.sortable ? "cursor-pointer select-none hover:text-amber-700 dark:hover:text-amber-300" : ""}
                                        onClick={() => col.sortable && onSort(col.key)}
                                    >
                                        <div className="flex items-center gap-1">
                                            {col.label}
                                            {col.sortable && <ArrowUpDown className="h-3 w-3" />}
                                        </div>
                                    </TableHead>
                                ))}
                                {(onEdit || onDelete) && (
                                    <TableHead className="w-20 text-right">Actions</TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((row) => (
                                <TableRow key={row._id}>
                                    {columns.map((col) => (
                                        <TableCell key={`${row._id}-${col.key}`}>
                                            {col.render ? col.render(row) : row[col.key]}
                                        </TableCell>
                                    ))}
                                    {(onEdit || onDelete) && (
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                {onEdit && (
                                                    <button
                                                        onClick={() => onEdit(row)}
                                                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-amber-100/70 hover:text-amber-700 dark:hover:bg-amber-400/15 dark:hover:text-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                                {onDelete && (
                                                    <button
                                                        onClick={() => onDelete(row)}
                                                        className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </CardContent>
      </Card>

      {/* Pagination Controls */}
      {!isLoading && data.length > 0 && (
          <div className="flex items-center justify-between">
              <div className="text-sm text-zinc-500 dark:text-zinc-400">
                  Showing {(pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
              </div>
              <div className="flex items-center gap-2">
                  <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onPageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                  >
                      <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                      Page {pagination.page} of {pagination.pages}
                  </span>
                  <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onPageChange(pagination.page + 1)}
                      disabled={pagination.page >= pagination.pages}
                  >
                      <ChevronRight className="h-4 w-4" />
                  </Button>
              </div>
          </div>
      )}
    </div>
  );
}
