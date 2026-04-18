import { useState } from "react";
import { Edit2, Trash2, PhoneCall, Phone, Clock, PhoneOff } from "lucide-react";
import { useTranslation } from "react-i18next";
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
import { type Turret } from "@/hooks/useTurrets";
import TablePagination from "@/components/TablePagination";
import { usePagination } from "@/hooks/usePagination";

interface TurretTableProps {
  turrets: Turret[];
  loading?: boolean;
  onEdit: (turret: Turret) => void;
  onDelete: (id: string) => void;
  callStateMap?: Map<string, string>;
}

const getCallStateBadge = (state: string) => {
  switch (state) {
    case "Ringing":
      return (
        <Badge className="bg-warning/20 text-warning border-warning/30 hover:bg-warning/30 gap-1 animate-pulse text-[10px] px-1.5 py-0.5">
          <Phone className="w-2.5 h-2.5" />
          Ringing
        </Badge>
      );
    case "Conversation":
      return (
        <Badge className="bg-success/20 text-success border-success/30 hover:bg-success/30 gap-1 text-[10px] px-1.5 py-0.5">
          <PhoneCall className="w-2.5 h-2.5" />
          Active
        </Badge>
      );
    case "CommonHold":
      return (
        <Badge className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 gap-1 text-[10px] px-1.5 py-0.5">
          <Clock className="w-2.5 h-2.5" />
          On Hold
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="gap-1 text-[10px] px-1.5 py-0.5 text-muted-foreground border-border/40">
          <PhoneOff className="w-2.5 h-2.5" />
          Idle
        </Badge>
      );
  }
};

const TurretTable = ({ turrets, loading, onEdit, onDelete, callStateMap }: TurretTableProps) => {
  const { t: tc } = useTranslation('common');
  const [deleteTarget, setDeleteTarget] = useState<Turret | null>(null);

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
  } = usePagination({ data: turrets });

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

  if (turrets.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 border border-border/30 rounded-lg bg-card/50">
        <span className="text-foreground">{tc('turret:table.noTurrets')}</span>
      </div>
    );
  }

  return (
    <>
    <div className="border border-border/30 rounded-lg overflow-hidden bg-card/50">
      <Table>
        <TableHeader>
          <TableRow className="border-border/30 hover:bg-transparent">
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.id')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.name')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.ipAddress')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.port')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.numberOfChannels')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('turret:fields.status')}</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Live State</TableHead>
            <TableHead className="font-display text-xs uppercase tracking-wider text-primary text-right">{tc('common:labels.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.map((turret) => {
            const callState = callStateMap?.get(turret.turretName) ?? "Idle";
            return (
              <TableRow
                key={turret.id}
                className={`border-border/30 hover:bg-secondary/30 transition-colors ${callState === "Ringing" ? "bg-warning/5" : callState === "Conversation" ? "bg-success/5" : ""}`}
              >
                <TableCell className="font-semibold text-sm text-foreground">{turret.turretId || turret.id}</TableCell>
                <TableCell className="font-semibold text-foreground">{turret.turretName || turret.name}</TableCell>
                <TableCell className="font-semibold text-sm text-foreground font-mono">{turret.ip}</TableCell>
                <TableCell className="font-semibold text-sm text-foreground">{turret.port}</TableCell>
                <TableCell className="font-semibold text-foreground">{turret.noOfChannel || "-"}</TableCell>
                <TableCell>
                  <Badge
                    variant={turret.isActive ? "default" : "destructive"}
                    className={turret.isActive
                      ? "bg-success/20 text-success border-success/30 hover:bg-success/30"
                      : "bg-destructive/20 text-destructive border-destructive/30 hover:bg-destructive/30"
                    }
                  >
                    {turret.isActive ? tc('common:status.active') : tc('common:status.inactive')}
                  </Badge>
                </TableCell>
                <TableCell>
                  {callStateMap ? getCallStateBadge(callState) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(turret)}
                      className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(turret)}
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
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
          <AlertDialogTitle>{tc('turret:modals.deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {tc('turret:modals.deleteConfirm', 'Are you sure you want to delete this turret? This action cannot be undone.', { name: deleteTarget?.turretName || deleteTarget?.name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tc('common:actions.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {tc('common:actions.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default TurretTable;
