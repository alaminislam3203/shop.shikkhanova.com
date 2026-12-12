import { svgArrowDown, svgArrowDownWhite } from "@/admin/assets/icons/svgIcons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown-menu";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";

const Dropdown = ({
  children,
  name = "options",
  options,
  setSelectedOption,
  primary = false,
  className,
  triggerClassName,
  searchable = false,
  searchPlaceholder,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options || [];
    const q = searchQuery.trim().toLowerCase();
    return (options || []).filter((opt) => {
      const text = `${opt?.label ?? ""} ${opt?.searchText ?? ""} ${opt?.value ?? ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [options, searchable, searchQuery]);

  return (
    <DropdownMenu
      className={(e) => e.stopPropagation()}
      onOpenChange={(open) => {
        if (!open) setSearchQuery("");
      }}
    >
      <DropdownMenuTrigger
        className="outline-none w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={
            triggerClassName ||
            `py-1.5 pl-4 pr-2.5 text-sm border flex items-center justify-between gap-2 select-none rounded-lg ${
              primary
                ? "border-white/75 text-white"
                : "border-black/15 dark:border-white/20 text-black dark:text-white/75"
            } ${className} w-full`
          }
        >
          <span className="truncate">{children}</span>
          <span className="hidden dark:block shrink-0">{svgArrowDownWhite}</span>
          <span className="dark:hidden shrink-0">{primary ? svgArrowDownWhite : svgArrowDown}</span>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[260px] max-h-80 overflow-y-auto">
        <DropdownMenuLabel className="font-medium">
          {t("common.select", "Select")} {name}
        </DropdownMenuLabel>
        {searchable && (
          <div
            className="px-2 pb-2"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder || t("common.searchPlaceholder", "Search...")}
                className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                autoFocus
              />
            </div>
          </div>
        )}
        <DropdownMenuSeparator />
        {filteredOptions.length === 0 ? (
          <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400 text-center">
            {t("common.noResultsFound", "No results found")}
          </div>
        ) : (
          filteredOptions.map((option, index) => (
            <DropdownMenuItem
              className={`${option?.icon && "gap-1.5"} w-full`}
              key={option?.value ?? index}
              onClick={() => {
                setSelectedOption(option);
                setSearchQuery("");
              }}
            >
              {option?.icon && <span className="scale-[0.85] ">{option?.icon}</span>}
              {option?.label}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default Dropdown;
