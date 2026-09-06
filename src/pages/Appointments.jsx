import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarClock, Plus, Pencil, Trash2, MapPin, User, CheckCircle, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { format, isToday, isTomorrow, isPast, parseISO, differenceInDays } from "date-fns";

const EMPTY = { title: "", doctor_name: "", appointment_date: "", location: "", reason: "", notes: "" };

export default function Appointments() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => base44.entities.Appointment.list("-appointment_date", 50),
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY);
    setDialogOpen(true);
  };

  const openEdit = (appt) => {
    setEditingId(appt.id);
    const dt = appt.appointment_date ? new Date(appt.appointment_date).toISOString().slice(0, 16) : "";
    setForm({
      title: appt.title || "",
      doctor_name: appt.doctor_name || "",
      appointment_date: dt,
      location: appt.location || "",
      reason: appt.reason || "",
      notes: appt.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error("Appointment title is required");
      return;
    }
    if (!form.appointment_date) {
      toast.error("Date and time are required");
      return;
    }
    try {
      const payload = { ...form, status: "upcoming" };
      if (editingId) {
        await base44.entities.Appointment.update(editingId, payload);
        toast.success("Appointment updated");
      } else {
        await base44.entities.Appointment.create(payload);
        toast.success("Appointment added");
      }
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setDialogOpen(false);
    } catch {
      toast.error("Could not save appointment");
    }
  };

  const handleDelete = async (appt) => {
    await base44.entities.Appointment.delete(appt.id);
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
    toast.success("Appointment removed");
  };

  const markCompleted = async (appt) => {
    await base44.entities.Appointment.update(appt.id, { status: "completed" });
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
    toast.success("Marked as completed");
  };

  const markCancelled = async (appt) => {
    await base44.entities.Appointment.update(appt.id, { status: "cancelled" });
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
    toast.success("Appointment cancelled");
  };

  // Sort: upcoming first by date, then past
  const sorted = [...appointments].sort((a, b) => {
    const da = a.appointment_date ? new Date(a.appointment_date) : new Date(0);
    const db = b.appointment_date ? new Date(b.appointment_date) : new Date(0);
    return da - db;
  });

  const upcoming = sorted.filter((a) => {
    if (a.status === "cancelled" || a.status === "completed") return false;
    return a.appointment_date && !isPast(parseISO(a.appointment_date));
  });
  const past = sorted.filter((a) => {
    if (a.status === "cancelled") return true;
    if (a.status === "completed") return true;
    return a.appointment_date && isPast(parseISO(a.appointment_date));
  });

  const getDateBadge = (dateStr) => {
    if (!dateStr) return null;
    const date = parseISO(dateStr);
    if (isToday(date)) return { text: "Today", className: "bg-red-100 text-red-700" };
    if (isTomorrow(date)) return { text: "Tomorrow", className: "bg-orange-100 text-orange-700" };
    const days = differenceInDays(date, new Date());
    if (days <= 7) return { text: `In ${days} days`, className: "bg-blue-100 text-blue-700" };
    return null;
  };

  const renderAppointment = (appt) => {
    const date = appt.appointment_date ? parseISO(appt.appointment_date) : null;
    const badge = getDateBadge(appt.appointment_date);
    const isCancelled = appt.status === "cancelled";
    const isCompleted = appt.status === "completed";

    return (
      <div
        key={appt.id}
        className={`p-4 rounded-xl border bg-card ${isCancelled ? "border-border/40 opacity-60" : "border-border/60"}`}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isCancelled ? "bg-muted" : "bg-primary/10"}`}>
              <CalendarClock className={`w-4 h-4 ${isCancelled ? "text-muted-foreground" : "text-primary"}`} />
            </div>
            <div>
              <p className={`text-sm font-semibold ${isCancelled ? "text-muted-foreground line-through" : "text-foreground"}`}>
                {appt.title}
              </p>
              {date && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {format(date, "EEE, MMM d · h:mm a")}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {badge && !isCancelled && !isCompleted && (
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.className}`}>
                {badge.text}
              </span>
            )}
            {isCompleted && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                <CheckCircle className="w-2.5 h-2.5" /> Done
              </span>
            )}
            {isCancelled && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 flex items-center gap-1">
                <XCircle className="w-2.5 h-2.5" /> Cancelled
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground mb-3">
          {appt.doctor_name && (
            <div className="flex items-center gap-2">
              <User className="w-3 h-3" /> {appt.doctor_name}
            </div>
          )}
          {appt.location && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3 h-3" /> {appt.location}
            </div>
          )}
          {appt.reason && <p className="text-muted-foreground/70">Reason: {appt.reason}</p>}
          {appt.notes && <p className="text-muted-foreground/70">{appt.notes}</p>}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-border/40">
          {!isCompleted && !isCancelled && (
            <>
              <Button variant="ghost" size="sm" onClick={() => markCompleted(appt)} className="h-7 text-xs gap-1 text-green-600 hover:text-green-700 hover:bg-green-50">
                <CheckCircle className="w-3 h-3" /> Complete
              </Button>
              <Button variant="ghost" size="sm" onClick={() => markCancelled(appt)} className="h-7 text-xs gap-1 text-muted-foreground hover:text-destructive">
                <XCircle className="w-3 h-3" /> Cancel
              </Button>
            </>
          )}
          <div className="flex-1" />
          <button onClick={() => openEdit(appt)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => handleDelete(appt)} className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Appointments</h1>
          <p className="text-sm text-muted-foreground">Reminders for upcoming doctor visits</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Add
        </Button>
      </div>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Upcoming ({upcoming.length})
          </h2>
          <div className="space-y-2">
            {upcoming.map(renderAppointment)}
          </div>
        </div>
      )}

      {/* Past */}
      {past.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Past Appointments</h2>
          <div className="space-y-2">
            {past.map(renderAppointment)}
          </div>
        </div>
      )}

      {upcoming.length === 0 && past.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <CalendarClock className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No appointments yet. Add one to get reminded.</p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Appointment" : "Add Appointment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Appointment Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Annual Checkup" />
            </div>
            <div>
              <Label>Doctor Name</Label>
              <Input value={form.doctor_name} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} placeholder="Dr. Smith" />
            </div>
            <div>
              <Label>Date & Time *</Label>
              <Input type="datetime-local" value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
            </div>
            <div>
              <Label>Location</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Office address or clinic" />
            </div>
            <div>
              <Label>Reason</Label>
              <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for visit" />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any additional notes..." />
            </div>
            <Button onClick={handleSave} className="w-full">{editingId ? "Save Changes" : "Add Appointment"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}