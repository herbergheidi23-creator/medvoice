import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pill, Plus, Pencil, Trash2, User, Building2 } from "lucide-react";
import { toast } from "sonner";

const EMPTY = { name: "", dosage: "", frequency: "", prescribed_by: "", pharmacy_name: "", pharmacy_phone: "", notes: "" };

export default function Medications() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: medications = [] } = useQuery({
    queryKey: ["medications"],
    queryFn: () => base44.entities.Medication.list("-created_date", 50),
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY);
    setDialogOpen(true);
  };

  const openEdit = (med) => {
    setEditingId(med.id);
    setForm({
      name: med.name || "",
      dosage: med.dosage || "",
      frequency: med.frequency || "",
      prescribed_by: med.prescribed_by || "",
      pharmacy_name: med.pharmacy_name || "",
      pharmacy_phone: med.pharmacy_phone || "",
      notes: med.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Medication name is required");
      return;
    }
    try {
      if (editingId) {
        await base44.entities.Medication.update(editingId, form);
        toast.success("Medication updated");
      } else {
        await base44.entities.Medication.create(form);
        toast.success("Medication added");
      }
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      setDialogOpen(false);
    } catch {
      toast.error("Could not save medication");
    }
  };

  const handleDelete = async (med) => {
    await base44.entities.Medication.delete(med.id);
    queryClient.invalidateQueries({ queryKey: ["medications"] });
    toast.success("Medication removed");
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Medications</h1>
          <p className="text-sm text-muted-foreground">Track prescriptions and pharmacies</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Add
        </Button>
      </div>

      {medications.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Pill className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No medications yet. Add one to keep track.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {medications.map((med) => (
            <div key={med.id} className="p-4 rounded-xl border border-border/60 bg-card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Pill className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{med.name}</p>
                    {(med.dosage || med.frequency) && (
                      <p className="text-xs text-muted-foreground">
                        {med.dosage}{med.dosage && med.frequency ? " · " : ""}{med.frequency}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(med)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(med)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-muted-foreground">
                {med.prescribed_by && (
                  <div className="flex items-center gap-2">
                    <User className="w-3 h-3" /> Prescribed by {med.prescribed_by}
                  </div>
                )}
                {med.pharmacy_name && (
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3 h-3" /> {med.pharmacy_name}
                    {med.pharmacy_phone && ` · ${med.pharmacy_phone}`}
                  </div>
                )}
                {med.notes && <p className="text-muted-foreground/70 pt-1">{med.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Medication" : "Add Medication"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Medication Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Lisinopril" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Dosage</Label>
                <Input value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="e.g., 10mg" />
              </div>
              <div>
                <Label>Frequency</Label>
                <Input value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} placeholder="e.g., Once daily" />
              </div>
            </div>
            <div>
              <Label>Prescribed By</Label>
              <Input value={form.prescribed_by} onChange={(e) => setForm({ ...form, prescribed_by: e.target.value })} placeholder="Doctor name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Pharmacy</Label>
                <Input value={form.pharmacy_name} onChange={(e) => setForm({ ...form, pharmacy_name: e.target.value })} placeholder="Pharmacy name" />
              </div>
              <div>
                <Label>Pharmacy Phone</Label>
                <Input value={form.pharmacy_phone} onChange={(e) => setForm({ ...form, pharmacy_phone: e.target.value })} placeholder="Phone number" />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any additional notes..." />
            </div>
            <Button onClick={handleSave} className="w-full">{editingId ? "Save Changes" : "Add Medication"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}