"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { COMMON_GROUND_TAGS } from "@/lib/app/coreAppData";

interface ExploreInterestsViewProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  onSeePeopleNearby: () => void;
}

export function ExploreInterestsView({
  activeCategory,
  onSelectCategory,
  onSeePeopleNearby,
}: ExploreInterestsViewProps) {
  const [search, setSearch] = useState("");

  const filteredTags = COMMON_GROUND_TAGS.filter((tag) =>
    tag.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="max-w-3xl space-y-6">
      {/* Search Input */}
      <div className="space-y-2">
        <p className="text-[14px] font-bold text-[#302436]">Explore interests</p>
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E6570] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search interests or places"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-[18px] bg-white border border-[#E5E0E5] text-[15px] text-[#302436] placeholder:text-[#6E6570] focus:outline-none focus:border-[#165CE0]"
          />
        </div>
      </div>

      {/* Two Featured Image Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onSelectCategory("Outdoors")}
          className="text-left group cursor-pointer"
        >
          <div className="aspect-[16/11] rounded-[20px] overflow-hidden bg-[#EFEBF5]">
            <img
              src="/images/welcome-couple.jpg"
              alt="The outdoors"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </div>
          <p className="mt-2.5 text-[16px] font-bold text-[#302436]">
            The outdoors
          </p>
          <p className="text-[13px] text-[#6E6570]">For the scenic route</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("Coffee people")}
          className="text-left group cursor-pointer"
        >
          <div className="aspect-[16/11] rounded-[20px] overflow-hidden bg-[#EFEBF5]">
            <img
              src="/images/face-check-guide.jpg"
              alt="Coffee people"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </div>
          <p className="mt-2.5 text-[16px] font-bold text-[#302436]">
            Coffee people
          </p>
          <p className="text-[13px] text-[#6E6570]">One more cup?</p>
        </button>
      </div>

      {/* Find your common ground pills */}
      <div className="space-y-3">
        <h2 className="text-[18px] font-bold text-[#302436]">
          Find your common ground
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {filteredTags.map((tag) => {
            const active = activeCategory === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectCategory(tag)}
                className={`min-h-[42px] px-4 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${active
                  ? "bg-[#165CE0] text-white"
                  : "bg-[#EFEBF5] text-[#165CE0] hover:bg-[#E4DDF0]"
                  }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Info Banner */}
      <div className="rounded-[20px] bg-[#EFEBF5] p-5">
        <p className="text-[16px] font-bold text-[#302436]">
          Less searching. More meaning.
        </p>
        <p className="mt-1 text-[14px] text-[#6E6570]">
          Discover people nearby who are looking for something real.
        </p>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onSeePeopleNearby}
        className="w-full min-h-[52px] rounded-[18px] bg-[#165CE0] text-white text-[15px] font-semibold hover:bg-[#124EC2] transition-colors cursor-pointer"
      >
        See people nearby
      </button>
    </div>
  );
}
