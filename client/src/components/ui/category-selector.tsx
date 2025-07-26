import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState("");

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

  const handleCreateNewCategory = () => {
    if (newCategoryInput.trim()) {
      onValueChange(newCategoryInput.trim());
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
    <div className="relative">
      <select 
        className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        value={value}
        onChange={(e) => {
          if (e.target.value === "__create_new__") {
            setShowNewCategoryInput(true);
          } else {
            onValueChange(e.target.value);
          }
        }}
        disabled={disabled}
      >
        <option value="" disabled>{placeholder}</option>
        {existingCategories.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
        <option value="__create_new__">+ Create new category</option>
      </select>
      
      {showNewCategoryInput && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 p-2 bg-white border border-gray-200 rounded-md shadow-lg">
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Enter new category name"
            value={newCategoryInput}
            onChange={(e) => setNewCategoryInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50"
              onClick={handleCreateNewCategory}
              disabled={!newCategoryInput.trim()}
            >
              Create
            </button>
            <button
              type="button"
              className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
              onClick={() => {
                setShowNewCategoryInput(false);
                setNewCategoryInput("");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}