import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserCog, Plus, Pencil, Trash2, Loader2, Stethoscope, Phone, MapPin, Save } from "lucide-react";
import { toast } from "sonner";

const EMPTY_PROFILE = {
  insurance_company: "",
  member_id: "",
  group_number: "",
  health_id_number: "",
  primary_doctor_name: "",
  primary_doctor_phone: "",
  primary_doctor_address: "",
  notes: "",
};

export default function HealthProfile() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [profileId, setProfileId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [providerDialog, setProviderDialog] = useState(null);
  const [editingProviderId, setEditingProviderId] = useState(null);
  const [providerForm, setProviderForm] = useState({ name: "", specialty: "", phone: "", address: "", notes: "" });
  const queryClient = useQueryClient();

  const { data: profiles = [] } = useQuery({
    queryKey: ["health-profile"],
    queryFn: () => base44.entities.HealthProfile.list("-created_date", 1),
  });

  const { data: providers = [] } = useQuery({
    queryKey: ["providers"],
    queryFn: () => base44.entities.Provider.list("-created_date", 50),
  });

  useEffect(() => {
    if (profiles.length > 0) {
      const p = profiles[0];
      setProfileId(p.id);
      setProfile({
        insurance_company: p.insurance_company || "",
        member_id: p.member_id || "",
        group_number: p.group_number || "",
        health_id_number: p.health_id_number || "",
        primary_doctor_name: p.primary_doctor_name || "",
        primary_doctor_phone: p.primary_doctor_phone || "",
        primary_doctor_address: p.primary_doctor_address || "",
        notes: p.notes || "",
      });
    }
  }, [profiles]);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      if (profileId) {
        await base44.entities.HealthProfile.update(profileId, profile);
      } else {
        const created = await base44.entities.HealthProfile.create(profile);
        setProfileId(created.id);
      }
      queryClient.invalidateQueries({ queryKey: ["health-profile"] });
      toast.success("Health profile saved!");
    } catch {
      toast.error("Could not save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const openAddProvider = () => {
    setProviderDialog("add");
    setEditingProviderId(null);
    setProviderForm({ name: "", specialty: "", phone: "", address: "", notes: "" });
  };

  const openEditProvider = (prov) => {
    setProviderDialog("edit");
    setEditingProviderId(prov.id);
    setProviderForm({
      name: prov.name || "",
      specialty: prov.specialty || "",
      phone: prov.phone || "",
      address: prov.address || "",
      notes: prov.notes || "",
    });
  };

  const handleDeleteProvider = async (prov) => {
    await base44.entities.Provider.delete(prov.id);
    queryClient.invalidateQueries({ queryKey: ["providers"] });
    toast.success("Provider removed");
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-8">
      {/* Insurance & Primary Doctor */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <UserCog className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Health Profile</h1>
            <p className="text-sm text-muted-foreground">Insurance & primary doctor info</p>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border/60 shadow-sm p-5 space-y-4">
          {/* Insurance Section */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 bg-primary rounded-full" />
              Insurance
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Insurance Company</Label>
                <Input
                  value={profile.insurance_company}
                  onChange={(e) => setProfile({ ...profile, insurance_company: e.target.value })}
                  placeholder="e.g., Blue Cross"
                />
              </div>
              <div>
                <Label className="text-xs">Member ID</Label>
                <Input
                  value={profile.member_id}
                  onChange={(e) => setProfile({ ...profile, member_id: e.target.value })}
                  placeholder="Member ID"
                />
              </div>
              <div>
                <Label className="text-xs">Group Number</Label>
                <Input
                  value={profile.group_number}
                  onChange={(e) => setProfile({ ...profile, group_number: e.target.value })}
                  placeholder="Group #"
                />
              </div>
              <div>
                <Label className="text-xs">Health ID Number</Label>
                <Input
                  value={profile.health_id_number}
                  onChange={(e) => setProfile({ ...profile, health_id_number: e.target.value })}
                  placeholder="Health ID"
                />
              </div>
            </div>
          </div>

          {/* Primary Doctor Section */}
          <div className="pt-2 border-t border-border/40">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 bg-primary rounded-full" />
              Primary Doctor
            </h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Doctor Name</Label>
                <Input
                  value={profile.primary_doctor_name}
                  onChange={(e) => setProfile({ ...profile, primary_doctor_name: e.target.value })}
                  placeholder="Dr. Jane Smith"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input
                    value={profile.primary_doctor_phone}
                    onChange={(e) => setProfile({ ...profile, primary_doctor_phone: e.target.value })}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <Label className="text-xs">Address</Label>
                  <Input
                    value={profile.primary_doctor_address}
                    onChange={(e) => setProfile({ ...profile, primary_doctor_address: e.target.value })}
                    placeholder="Office address"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="pt-2 border-t border-border/40">
            <Label className="text-xs">Notes</Label>
            <Textarea
              value={profile.notes}
              onChange={(e) => setProfile({ ...profile, notes: e.target.value })}
              placeholder="Any additional health notes..."
              className="text-sm"
            />
          </div>

          <Button onClick={handleSaveProfile} disabled={isSaving} className="w-full gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </Button>
        </div>
      </div>

      {/* Other Providers */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Stethoscope className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Other Providers</h2>
              <p className="text-xs text-muted-foreground">Specialists & regular doctors</p>
            </div>
          </div>
          <Button onClick={openAddProvider} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> Add
          </Button>
        </div>

        {providers.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border border-border/60">
            <Stethoscope className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No providers added yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {providers.map((prov) => (
              <div key={prov.id} className="p-4 rounded-xl border border-border/60 bg-card">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{prov.name}</p>
                    {prov.specialty && (
                      <span className="text-[10px] font-medium uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        {prov.specialty}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditProvider(prov)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteProvider(prov)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1 text-xs text-muted-foreground">
                  {prov.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3 h-3" /> {prov.phone}
                    </div>
                  )}
                  {prov.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3 h-3" /> {prov.address}
                    </div>
                  )}
                  {prov.notes && <p className="text-muted-foreground/70 pt-1">{prov.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Provider Dialog */}
      <Dialog open={!!providerDialog} onOpenChange={(open) => !open && setProviderDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{providerDialog === "edit" ? "Edit Provider" : "Add Provider"}</DialogTitle>
          </DialogHeader>
          <ProviderForm
            form={providerForm}
            setForm={setProviderForm}
            onSave={async () => {
              if (!providerForm.name.trim()) {
                toast.error("Provider name is required");
                return;
              }
              try {
                if (editingProviderId) {
                  await base44.entities.Provider.update(editingProviderId, providerForm);
                  toast.success("Provider updated");
                } else {
                  await base44.entities.Provider.create(providerForm);
                  toast.success("Provider added");
                }
                queryClient.invalidateQueries({ queryKey: ["providers"] });
                setProviderDialog(null);
              } catch {
                toast.error("Could not save provider");
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProviderForm({ form, setForm, onSave }) {
  return (
    <div className="space-y-3">
      <div>
        <Label>Provider Name *</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. John Doe" />
      </div>
      <div>
        <Label>Specialty</Label>
        <Input value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="e.g., Cardiologist" />
      </div>
      <div>
        <Label>Phone</Label>
        <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(555) 123-4567" />
      </div>
      <div>
        <Label>Address</Label>
        <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Office address" />
      </div>
      <div>
        <Label>Notes</Label>
        <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any notes..." />
      </div>
      <Button onClick={onSave} className="w-full">Save</Button>
    </div>
  );
}