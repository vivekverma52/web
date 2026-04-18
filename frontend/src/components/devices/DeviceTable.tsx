import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import { type Device } from "@/hooks/useDevices";
import TablePagination from "@/components/TablePagination";
import { usePagination } from "@/hooks/usePagination";

interface DeviceTableProps {
  devices: Device[];
  loading?: boolean;
  onEdit: (device: Device) => void;
  onDelete: (id: string) => void;
}

const DeviceTable = ({ devices, loading, onEdit, onDelete }: DeviceTableProps) => {
  const { t: tc } = useTranslation("common");
  const [deleteTarget, setDeleteTarget] = useState<Device | null>(null);

  const handleDelete = () => {
    if (!deleteTarget) return;
    onDelete(deleteTarget.id);
    setDeleteTarget(null);
  };

  const {
    paginatedData,
    currentPage,
    pageSize,
    totalItems,
    handlePageChange,
    handlePageSizeChange,
  } = usePagination({ data: devices });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-foreground text-sm">{tc('common:status.loading')}</span>
        </div>
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 border border-border/30 rounded-lg bg-card/50">
        <span className="text-foreground">No devices found. Create one to get started.</span>
      </div>
    );
  }

  return (
    <>
    <div className="border border-border/30 rounded-lg overflow-hidden bg-card/50">
      <Table>
        <TableHeader>
          <TableRow className="border-border/30 hover:bg-transparent">
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Device ID</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Display Number</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Phone Name</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Status</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.map((device) => (
            <TableRow key={device.id} className="border-border/30 hover:bg-secondary/30">
              <TableCell className="font-semibold text-sm text-foreground">{device.deviceIdentifier}</TableCell>
              <TableCell className="font-semibold text-sm text-foreground">{device.displayNumber}</TableCell>
              <TableCell className="font-semibold text-foreground">{device.phoneName}</TableCell>
              <TableCell>
                <Badge
                  variant={device.isActive ? "default" : "destructive"}
                  className={device.isActive 
                    ? "bg-success/20 text-success border-success/30 hover:bg-success/30" 
                    : "bg-destructive/20 text-destructive border-destructive/30 hover:bg-destructive/30"
                  }
                >
                  {device.isActive ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(device)}
                    className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(device)}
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
        currentPage={currentPage}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>

    <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Device</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete device "{deleteTarget?.phoneName}"? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default DeviceTable;
