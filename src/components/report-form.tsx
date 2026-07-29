"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createItemAction, type ActionState } from "@/app/items/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ITEM_CATEGORIES, type ItemType } from "@/lib/types";

function SubmitButton({ type }: { type: ItemType }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending
        ? "Submitting…"
        : type === "lost"
          ? "Report lost item"
          : "Report found item"}
    </Button>
  );
}

export function ReportForm({ defaultType }: { defaultType: ItemType }) {
  const [type, setType] = useState<ItemType>(defaultType);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, formAction] = useActionState<ActionState, FormData>(
    createItemAction,
    undefined
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="type" value={type} />

      <Tabs value={type} onValueChange={(v) => setType(v as ItemType)}>
        <TabsList className="w-full">
          <TabsTrigger value="lost" className="flex-1">
            I lost something
          </TabsTrigger>
          <TabsTrigger value="found" className="flex-1">
            I found something
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Item title</Label>
        <Input
          id="title"
          name="title"
          placeholder="e.g. Black leather wallet"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={4}
          placeholder="Distinguishing details — brand, contents, scratches, stickers…"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="category">Category</Label>
          <Select name="category">
            <SelectTrigger id="category" className="w-full">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {ITEM_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="color">Color</Label>
          <Input id="color" name="color" placeholder="e.g. Black" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="location">
            {type === "lost" ? "Last seen near" : "Found near"}
          </Label>
          <Input
            id="location"
            name="location"
            placeholder="e.g. Library, 2nd floor"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="item_date">Date</Label>
          <Input id="item_date" name="item_date" type="date" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="image">
          Photo <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="image"
          name="image"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : null);
          }}
        />
        <p className="text-xs text-muted-foreground">
          A photo lets the matching engine compare it visually against other
          reports — recommended.
        </p>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Selected item preview"
            className="mt-1 h-40 w-40 rounded-md border border-border object-cover"
          />
        )}
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <SubmitButton type={type} />
    </form>
  );
}
