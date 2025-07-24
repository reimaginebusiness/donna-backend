import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, Building2, Image, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface CompanyBrandingSettingsProps {
  onClose?: () => void;
}

export function CompanyBrandingSettings({ onClose }: CompanyBrandingSettingsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [companyName, setCompanyName] = useState(user?.companyName || "");
  const [companyLogo, setCompanyLogo] = useState(user?.companyLogo || "");
  const [logoPreview, setLogoPreview] = useState(user?.companyLogo || "");

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { companyName?: string; companyLogo?: string }) => {
      const response = await apiRequest("PUT", "/api/user/profile", data);
      return response.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Branding updated",
        description: "Your company branding has been saved successfully.",
      });
      if (onClose) onClose();
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update company branding",
        variant: "destructive",
      });
    },
  });

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }
      
      img.onload = () => {
        try {
          // Calculate optimal dimensions (max 200x200 for logos)
          const maxSize = 200;
          let { width, height } = img;
          
          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          // Clear canvas and draw image
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to base64 with compression
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          // Clean up object URL
          URL.revokeObjectURL(img.src);
          
          resolve(compressedDataUrl);
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = (error) => {
        URL.revokeObjectURL(img.src);
        reject(new Error('Failed to load image'));
      };
      
      // Create object URL for the file
      const objectUrl = URL.createObjectURL(file);
      img.src = objectUrl;
    });
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (PNG, JPG, GIF, etc.)",
        variant: "destructive",
      });
      return;
    }

    try {
      // Show loading state
      toast({
        title: "Processing image...",
        description: "Optimizing your logo for best performance.",
      });
      
      // Compress the image automatically
      const compressedImage = await compressImage(file);
      setCompanyLogo(compressedImage);
      setLogoPreview(compressedImage);
      
      toast({
        title: "Logo uploaded",
        description: "Image has been optimized and is ready to save.",
      });
    } catch (error) {
      console.error('Image compression error:', error);
      
      // Fallback: try to load image without compression
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          setCompanyLogo(result);
          setLogoPreview(result);
          toast({
            title: "Logo uploaded",
            description: "Image uploaded successfully (uncompressed).",
          });
        }
      };
      reader.onerror = () => {
        toast({
          title: "Upload failed",
          description: "Failed to process the image. Please try a different file format (JPG, PNG).",
          variant: "destructive",
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    updateProfileMutation.mutate({
      companyName: companyName.trim() || undefined,
      companyLogo: companyLogo || undefined,
    });
  };

  const handleRemoveLogo = () => {
    setCompanyLogo("");
    setLogoPreview("");
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Company Branding
            </CardTitle>
            <CardDescription>
              Customize how your company appears in The Donna interface
            </CardDescription>
          </div>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Company Name */}
        <div className="space-y-2">
          <Label htmlFor="companyName">Company Name</Label>
          <Input
            id="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Enter your company name"
            className="text-lg"
          />
          <p className="text-sm text-muted-foreground">
            This will appear in the header next to your username
          </p>
        </div>

        {/* Company Logo */}
        <div className="space-y-4">
          <Label>Company Logo</Label>
          
          {/* Logo Preview */}
          {logoPreview && (
            <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/50">
              <div className="relative">
                <img
                  src={logoPreview}
                  alt="Company logo preview"
                  className="w-16 h-16 object-contain rounded border bg-white"
                />
              </div>
              <div className="flex-1">
                <p className="font-medium">Current Logo</p>
                <p className="text-sm text-muted-foreground">
                  This logo will appear in the header
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRemoveLogo}
                disabled={updateProfileMutation.isPending}
              >
                Remove
              </Button>
            </div>
          )}

          {/* Logo Upload */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
              id="logoUpload"
              disabled={updateProfileMutation.isPending}
            />
            <label htmlFor="logoUpload" className="cursor-pointer">
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-gray-400" />
                <div>
                  <p className="font-medium">
                    {logoPreview ? "Replace Logo" : "Upload Logo"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, JPG, GIF up to 2MB
                  </p>
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Preview */}
        {(companyName || logoPreview) && (
          <div className="space-y-2">
            <Label>Header Preview</Label>
            <div className="p-4 border rounded-lg bg-gradient-to-br from-slate-50 to-blue-50">
              <div className="flex items-center gap-4 bg-white/80 backdrop-blur rounded-lg px-4 py-2 border shadow-sm">
                {logoPreview && (
                  <img
                    src={logoPreview}
                    alt="Company logo"
                    className="w-10 h-10 object-contain rounded border bg-white"
                  />
                )}
                <div>
                  {companyName && (
                    <p className="text-lg font-semibold text-gray-900">{companyName}</p>
                  )}
                  {user?.role === "admin" && (
                    <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      Admin Access
                    </div>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                This is how your branding will appear in the header
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          {onClose && (
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={updateProfileMutation.isPending}
            className="min-w-[100px]"
          >
            {updateProfileMutation.isPending ? (
              "Saving..."
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        <Alert>
          <AlertDescription>
            Your company branding will be visible to you and other users who access your Donna instance.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}