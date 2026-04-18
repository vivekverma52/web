import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type HostConfig } from "@/hooks/useHostConfigs";

interface UpdateHostConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  configData: HostConfig;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: () => void;
}

const UpdateHostConfigModal = ({
  isOpen,
  onClose,
  configData,
  handleChange,
  handleSubmit,
}: UpdateHostConfigModalProps) => {
  const { t } = useTranslation("hostConfig");
  const { t: tc } = useTranslation("common");
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg bg-card border-border/50">
        <DialogHeader>
          <DialogTitle className="font-display text-xl tracking-wider text-primary">
            {t('modals.editTitle')}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="hostName" className="text-sm font-medium text-muted-foreground">
              {t('fields.hostName')}
            </Label>
            <Input
              id="hostName"
              name="hostName"
              value={configData.hostName || ""}
              onChange={handleChange}
              placeholder={t('placeholders.hostName')}
              className="bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="ipAddress" className="text-sm font-medium text-muted-foreground">
              {t('table.ipAddress')}
            </Label>
            <Input
              id="ipAddress"
              name="ipAddress"
              value={configData.ipAddress || ""}
              onChange={handleChange}
              placeholder={t('placeholders.ipAddress')}
              className="bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-border/50 hover:bg-secondary/50"
          >
            {tc('actions.cancel')}
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {tc('actions.update')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateHostConfigModal;
