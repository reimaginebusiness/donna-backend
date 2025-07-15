import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import type { InventoryItem } from "@shared/schema";

interface CategorySelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function CategorySelector({
  value,
  onValueChange,
  placeholder = "Select category...",
  disabled = false,
}: CategorySelectorProps) {
  const [open, setOpen] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

  const { data: items = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Default categories
  const defaultCategories = [
    "Raw materials",
    "Semi-finished goods", 
    "Finished goods",
    "Packaging"
  ];

  // Get unique categories from existing items, excluding unwanted ones
  const existingItemCategories = items
    .map(item => item.category)
    .filter(Boolean)
    .filter(category => 
      category !== "Beverages" && // Remove beverages
      category !== "Raw Materials" // Remove duplicate with different casing
    );

  const existingCategories = Array.from(
    new Set([
      ...defaultCategories,
      ...existingItemCategories
    ])
  ).sort();

  const handleSelectCategory = (category: string) => {
    onValueChange(category);
    setOpen(false);
    setShowNewCategoryInput(false);
    setNewCategoryInput("");
  };

  const handleCreateNewCategory = () => {
    if (newCategoryInput.trim()) {
      onValueChange(newCategoryInput.trim());
      setOpen(false);
      setShowNewCategoryInput(false);
      setNewCategoryInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && newCategoryInput.trim()) {
      e.preventDefault();
      handleCreateNewCategory();
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Search categories..." />
          <CommandList>
            <CommandEmpty>
              <div className="p-2">
                <p className="text-sm text-muted-foreground mb-2">
                  No categories found.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNewCategoryInput(true)}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create new category
                </Button>
              </div>
            </CommandEmpty>
            <CommandGroup>
              {existingCategories.map((category) => (
                <CommandItem
                  key={category}
                  value={category}
                  onSelect={() => handleSelectCategory(category)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === category ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {category}
                </CommandItem>
              ))}
              {existingCategories.length > 0 && (
                <CommandItem
                  onSelect={() => setShowNewCategoryInput(true)}
                  className="border-t"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create new category
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
        {showNewCategoryInput && (
          <div className="p-2 border-t">
            <div className="flex gap-2">
              <Input
                placeholder="Enter new category name"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1"
                autoFocus
              />
              <Button
                size="sm"
                onClick={handleCreateNewCategory}
                disabled={!newCategoryInput.trim()}
              >
                Add
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}