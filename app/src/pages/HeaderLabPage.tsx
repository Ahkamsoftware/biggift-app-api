import React, { useState } from "react";
import { BLOG_DESCRIPTION, BLOG_TOPICS } from "@/components/PageHeader/blogTopics";
import { CalendarHeader } from "@/components/PageHeader/CalendarHeader";
import { CatalogueBookHeader } from "@/components/PageHeader/CatalogueBookHeader";
import { ConciergeHeader } from "@/components/PageHeader/ConciergeHeader";
import { EditorialHeader } from "@/components/PageHeader/EditorialHeader";
import { GalleryHeader } from "@/components/PageHeader/GalleryHeader";
import { ImpactHeader } from "@/components/PageHeader/ImpactHeader";
import { IndexHeader } from "@/components/PageHeader/IndexHeader";
import { LegacyHeader } from "@/components/PageHeader/LegacyHeader";
import { MosaicHeader } from "@/components/PageHeader/MosaicHeader";
import { StorefrontHeader } from "@/components/PageHeader/StorefrontHeader";
import { ThemeShowcaseHeader } from "@/components/PageHeader/ThemeShowcaseHeader";
import { UnwrappedHeader } from "@/components/PageHeader/UnwrappedHeader";
import { VersionSwitcher } from "@/components/PageHeader/VersionSwitcher";
import { WheelHeader } from "@/components/PageHeader/WheelHeader";

/** In order: the position is the version number used in design reviews. */
const VERSIONS = [
  { id: "1", label: "Editorial", Header: EditorialHeader },
  { id: "2", label: "Unwrapped", Header: UnwrappedHeader },
  { id: "3", label: "Mosaic", Header: MosaicHeader },
  { id: "4", label: "Index (Blog)", Header: IndexHeader },
  { id: "5", label: "Wheel", Header: WheelHeader },
  { id: "6", label: "Concierge", Header: ConciergeHeader },
  { id: "7", label: "Gallery", Header: GalleryHeader },
  { id: "8", label: "Calendar", Header: CalendarHeader },
  { id: "9", label: "About Us", Header: LegacyHeader },
  { id: "10", label: "Case Studies", Header: ImpactHeader },
  { id: "11", label: "Brand Store", Header: StorefrontHeader },
  { id: "12", label: "Catalogue", Header: CatalogueBookHeader },
  { id: "13", label: "Themes", Header: ThemeShowcaseHeader },
];

/** Development only (/design/headers): every header design, for choosing where to reuse one. */
export default function HeaderLabPage() {
  const [version, setVersion] = useState(() => new URLSearchParams(window.location.search).get("v") ?? "1");
  const [search, setSearch] = useState("");
  const { Header } = VERSIONS.find((v) => v.id === version) ?? VERSIONS[0];

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header
        key={version}
        eyebrow="The BIGGIFT Blog"
        description={BLOG_DESCRIPTION}
        topics={BLOG_TOPICS}
        searchPlaceholder="Search articles..."
        searchValue={search}
        onSearchChange={setSearch}
        onSearchSubmit={() => {}}
      />
      <VersionSwitcher options={VERSIONS} value={version} onChange={setVersion} />
    </div>
  );
}
