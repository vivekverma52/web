import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Edit2, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { type HostConfig } from "@/hooks/useHostConfigs";
import TablePagination from "@/components/TablePagination";

interface HostConfigTableProps {
  hostConfigs: HostConfig[];
  loading?: boolean;
  onEdit: (config: HostConfig) => void;
  onDelete: (id: string) => void;
  onSearchByIp: (ip: string) => void;
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

const HostConfigTable = ({ hostConfigs, loading, onEdit, onDelete, onSearchByIp, totalItems, currentPage, pageSize, onPageChange, onPageSizeChange }: HostConfigTableProps) => {
  const { t } = useTranslation("hostConfig");
  const { t: tc } = useTranslation("common");
  const [deleteTarget, setDeleteTarget] = useState<HostConfig | null>(null);
  const [searchIp, setSearchIp] = useState("");

  const handleDelete = () => {
    if (!deleteTarget) return;
    onDelete(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleSearch = () => {
    if (searchIp.trim()) {
      onSearchByIp(searchIp.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-foreground text-sm">{t('table.loading')}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Search by IP */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('table.searchByIp')}
            value={searchIp}
            onChange={(e) => setSearchIp(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-9 bg-secondary/50 border-border/50 focus:border-primary"
          />
        </div>
        <Button
          size="sm"
          onClick={handleSearch}
          className="h-9 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {tc('actions.search')}
        </Button>
      </div>

      {hostConfigs.length === 0 ? (
        <div className="flex items-center justify-center py-12 border border-border/30 rounded-lg bg-card/50">
          <span className="text-foreground">{t('table.noHostsFound')}</span>
        </div>
      ) : (
        <div className="border border-border/30 rounded-lg overflow-hidden bg-card/50">
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('table.hostName')}</TableHead>
                <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('table.ipAddress')}</TableHead>
                <TableHead className="font-display text-xs uppercase tracking-wider text-primary text-right">{tc('labels.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hostConfigs.map((config, index) => (
                <TableRow key={config.id || index} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-sm text-foreground">{config.hostName}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground font-mono">{config.ipAddress}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(config)}
                        className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(config)}
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            currentPage={currentPage + 1}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={(page) => onPageChange(page - 1)}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('modals.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('messages.deleteConfirmHost', { name: deleteTarget?.hostName, ip: deleteTarget?.ipAddress })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {tc('actions.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default HostConfigTable;
