"use client";

import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CreditCard,
  GripVertical,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import type { Person } from "@/lib/cricsplit/types";
import { BottomSheet, EmptyState, Input, PrimaryButton } from "../components/ui";
import { useCricSplit } from "../state/cricsplit-provider";

const emptyDraft = {
  name: "",
  phone: "",
  email: "",
  accountName: "",
  accountNumber: "",
};

type PersonDraft = typeof emptyDraft;

export function PeopleView() {
  const { people, addPerson, updatePerson, deletePerson, reorderPeople } =
    useCricSplit();
  const [sheetMode, setSheetMode] = useState<"add" | "profile" | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PersonDraft>(emptyDraft);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const selectedPerson =
    people.find((person) => person.id === selectedPersonId) ?? null;

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = people.findIndex((person) => person.id === active.id);
    const newIndex = people.findIndex((person) => person.id === over.id);
    reorderPeople(arrayMove(people, oldIndex, newIndex));
  }

  function openProfile(personId: string) {
    const person = people.find((item) => item.id === personId);
    if (person) {
      setDraft({
        name: person.name,
        phone: person.phone ?? "",
        email: person.email ?? "",
        accountName: person.accountName ?? "",
        accountNumber: person.accountNumber ?? "",
      });
    }
    setSelectedPersonId(personId);
    setSheetMode("profile");
  }

  function openAddPerson() {
    setDraft(emptyDraft);
    setSelectedPersonId(null);
    setSheetMode("add");
  }

  function saveDraft() {
    if (sheetMode === "add") {
      if (addPerson(draft)) {
        setSheetMode(null);
      }
      return;
    }

    if (!selectedPerson) {
      return;
    }

    updatePerson(selectedPerson.id, "name", draft.name);
    updatePerson(selectedPerson.id, "phone", draft.phone);
    updatePerson(selectedPerson.id, "email", draft.email);
    updatePerson(selectedPerson.id, "accountName", draft.accountName);
    updatePerson(selectedPerson.id, "accountNumber", draft.accountNumber);
    setSheetMode(null);
  }

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-black">People</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-muted">
            Tap a person to view or edit details. Drag handles set the split order.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddPerson}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-white shadow-lg shadow-primary/15"
          aria-label="Add person"
        >
          <Plus size={22} />
        </button>
      </div>

      {people.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No people yet"
          body="Add your friends once, then reuse them across every bill."
          action="Add person"
          onAction={openAddPerson}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={people.map((person) => person.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {people.map((person) => (
                <SortablePerson
                  key={person.id}
                  person={person}
                  onOpen={openProfile}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <BottomSheet
        open={sheetMode !== null}
        title={sheetMode === "add" ? "Add person" : selectedPerson?.name ?? "Person"}
        onClose={() => setSheetMode(null)}
      >
        {sheetMode === "profile" && selectedPerson && (
          <div className="mb-4 rounded-[18px] bg-primary-strong p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-white/12 text-xl font-black">
                {selectedPerson.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xl font-black">{selectedPerson.name}</p>
                <p className="text-sm font-semibold text-white/55">Person profile</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 text-sm font-semibold text-white/80">
              <ProfileLine icon={Phone} text={selectedPerson.phone || "No phone"} />
              <ProfileLine icon={Mail} text={selectedPerson.email || "No email"} />
              <ProfileLine
                icon={CreditCard}
                text={selectedPerson.accountNumber || "No account"}
              />
            </div>
          </div>
        )}

        <div className="space-y-3">
          <Input
            label="Name"
            required
            value={draft.name}
            onChange={(value) => setDraft({ ...draft, name: value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={draft.phone}
              onChange={(value) => setDraft({ ...draft, phone: value })}
            />
            <Input
              label="Email"
              value={draft.email}
              onChange={(value) => setDraft({ ...draft, email: value })}
            />
          </div>
          <Input
            label="Account title"
            value={draft.accountName}
            onChange={(value) => setDraft({ ...draft, accountName: value })}
          />
          <Input
            label="Account number"
            value={draft.accountNumber}
            onChange={(value) => setDraft({ ...draft, accountNumber: value })}
          />
          <PrimaryButton disabled={!draft.name.trim()} onClick={saveDraft}>
            {sheetMode === "add" ? "Add person" : "Save changes"}
          </PrimaryButton>
          {sheetMode === "profile" && selectedPerson && (
            <button
              type="button"
              onClick={() => {
                deletePerson(selectedPerson.id);
                setSheetMode(null);
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#fff0ea] text-sm font-black text-danger"
            >
              <Trash2 size={17} />
              Delete person
            </button>
          )}
        </div>
      </BottomSheet>
    </section>
  );
}

function ProfileLine({
  icon: Icon,
  text,
}: {
  icon: typeof Phone;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={15} className="text-accent" />
      <span className="truncate">{text}</span>
    </div>
  );
}

function SortablePerson({
  person,
  onOpen,
}: {
  person: Person;
  onOpen: (personId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: person.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-3 shadow-sm shadow-black/[0.03]"
    >
      <button
        type="button"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-surface-muted text-muted"
        aria-label="Drag person"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={19} />
      </button>
      <button
        type="button"
        onClick={() => onOpen(person.id)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-strong text-base font-black text-white">
          {person.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-black">{person.name}</span>
          <span className="block truncate text-sm font-semibold text-muted">
            {person.accountNumber ? "Account added" : "Tap to add details"}
          </span>
        </span>
        <Pencil size={17} className="text-muted" />
      </button>
    </div>
  );
}
