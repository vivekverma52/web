import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUpdateLocation } from "@/hooks/useLocations";
import { useToast } from "@/hooks/use-toast";
import type { LocationOption } from "@/hooks/useLocations";

const schema = z.object({
  cityName: z.string().min(1, "City name is required").max(100),
  latitude: z.string().min(1, "Latitude is required"),
  longitude: z.string().min(1, "Longitude is required"),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: LocationOption | null;
}

export const UpdateLocationModal = ({ open, onOpenChange, location }: Props) => {
  const { toast } = useToast();
  const updateLocation = useUpdateLocation();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { cityName: "", latitude: "", longitude: "" },
  });

  useEffect(() => {
    if (location) {
      form.reset({
        cityName: location.cityName,
        latitude: location.latitude,
        longitude: location.longitude,
      });
    }
  }, [location, form]);

  const onSubmit = async (data: FormData) => {
    if (!location) return;
    try {
      await updateLocation.mutateAsync({ id: location.id, ...data });
      toast({ title: "Location updated successfully" });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Failed to update location",
        variant: "destructive",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Edit Location: {location?.cityName}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="cityName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Tokyo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="latitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Latitude</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 35.6762" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="longitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Longitude</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 139.6503" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button type="submit" disabled={updateLocation.isPending} className="w-full sm:w-auto">
                {updateLocation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
