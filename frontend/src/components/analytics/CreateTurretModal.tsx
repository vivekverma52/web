import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Turret, TurretChannel } from "@/hooks/useTurrets";
import { useLocations } from "@/hooks/useLocations";

interface CreateTurretModalProps {
  isOpen: boolean;
  onClose: () => void;
  turretData: Partial<Turret>;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: () => void;
  onTurretDataChange: (data: Partial<Turret>) => void;
}

const CreateTurretModal = ({
  isOpen,
  onClose,
  turretData,
  handleChange,
  handleSubmit,
  onTurretDataChange
}: CreateTurretModalProps) => {
  const { t: tc } = useTranslation('common');
  const { data: locations = [] } = useLocations();

  const handleLocationSelect = (locationId: string) => {
    const loc = locations.find((l) => String(l.id) === locationId);
    if (loc) {
      onTurretDataChange({
        ...turretData,
        officeLocation: loc.cityName,
        latitude: loc.latitude,
        longitude: loc.longitude,
      });
    }
  };

  // Handle channel count change - dynamically add/remove channel fields
  const handleChannelCountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const count = parseInt(e.target.value) || 0;
    const currentChannels = turretData.channels || [];
    
    let newChannels: TurretChannel[] = [];
    
    if (count > currentChannels.length) {
      // Add new channels
      newChannels = [...currentChannels];
      for (let i = currentChannels.length; i < count; i++) {
        newChannels.push({ port: "", channel: i + 1 });
      }
    } else if (count < currentChannels.length) {
      // Remove channels
      newChannels = currentChannels.slice(0, count);
    } else {
      newChannels = currentChannels;
    }
    
    onTurretDataChange({
      ...turretData,
      noOfChannel: count,
      channels: newChannels,
    });
  };

  // Handle individual channel field changes
  const handleChannelChange = (index: number, field: keyof TurretChannel, value: string) => {
    const newChannels = [...(turretData.channels || [])];
    newChannels[index] = {
      ...newChannels[index],
      [field]: field === "port" || field === "channel" ? (value === "" ? "" : parseInt(value) || 0) : value,
    };
    onTurretDataChange({
      ...turretData,
      channels: newChannels,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl bg-card border-border/50 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-center bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {tc('turret:modals.createTitle')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Row 1: Turret ID & Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.id')}</Label>
              <Input
                name="turretId"
                value={turretData.turretId || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.turretId')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.name')}</Label>
              <Input
                name="turretName"
                value={turretData.turretName || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.turretName')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
          </div>

          {/* Row 2: IP & Port */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.ipAddress')}</Label>
              <Input
                name="ip"
                value={turretData.ip || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.ipAddress')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.port')}</Label>
              <Input
                type="number"
                name="port"
                value={turretData.port || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.port')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
          </div>

          {/* Row 3: Notification IP & Subscribe Port */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.notificationIp')}</Label>
              <Input
                name="notificationIP"
                value={turretData.notificationIP || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.notificationIp')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.subscribePort')}</Label>
              <Input
                type="number"
                name="subscribePort"
                value={turretData.subscribePort || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.subscribePort')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
          </div>

          {/* Row 4: Profile Name & Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.profileName')}</Label>
              <Input
                name="profileName"
                value={turretData.profileName || ""}
                onChange={handleChange}
                placeholder={tc('turret:placeholders.profileName')}
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.officeLocation')}</Label>
              <Select
                value={String(locations.find(l => l.cityName === turretData.officeLocation)?.id ?? "")}
                onValueChange={handleLocationSelect}
              >
                <SelectTrigger className="bg-secondary/50 border-border/50 focus:border-primary">
                  <SelectValue placeholder={tc('turret:placeholders.officeLocation')} />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={String(loc.id)}>
                      {loc.cityName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 6: Number of Channels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground text-sm">{tc('turret:fields.numberOfChannels')}</Label>
              <Input
                type="number"
                name="noOfChannel"
                value={turretData.noOfChannel || ""}
                onChange={handleChannelCountChange}
                placeholder={tc('turret:placeholders.numberOfChannels')}
                min="0"
                max="20"
                className="bg-secondary/50 border-border/50 focus:border-primary"
              />
            </div>
          </div>

          {/* Dynamic Channel Fields */}
          {turretData.channels && turretData.channels.length > 0 && (
            <div className="space-y-4 p-4 bg-secondary/20 rounded-lg border border-border/30">
              <Label className="text-muted-foreground text-sm font-semibold">{tc('turret:fields.channelConfiguration')}</Label>
              <div className="grid grid-cols-1 gap-4">
                {turretData.channels.map((channel, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4 p-3 bg-card/50 rounded-lg border border-border/20">
                    <div className="space-y-2">
                      <Label className="text-muted-foreground text-xs">{tc('turret:fields.channelPort', 'Channel {{number}} - Port', { number: index + 1 })}</Label>
                      <Input
                        type="number"
                        value={channel.port || ""}
                        onChange={(e) => handleChannelChange(index, "port", e.target.value)}
                        placeholder={tc('turret:placeholders.channelPort')}
                        className="bg-secondary/50 border-border/50 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-muted-foreground text-xs">{tc('turret:fields.channelNumberLabel')}</Label>
                      <Input
                        type="number"
                        value={channel.channel || ""}
                        onChange={(e) => handleChannelChange(index, "channel", e.target.value)}
                        placeholder={tc('turret:placeholders.channelNumber')}
                        className="bg-secondary/50 border-border/50 focus:border-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border/30">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            {tc('common:actions.cancel')}
          </Button>
          <Button onClick={handleSubmit} className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyan">
            {tc('turret:actions.create')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTurretModal;
