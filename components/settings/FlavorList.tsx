import { getApiLoadErrorMessage } from "../../lib/api/errors";
import type { ApiBottleSize, FlavorDto } from "../../lib/api/types";
import { isMultiFruit } from "../../lib/production";
import { C } from "../../lib/theme";
import { useGetFlavorsQuery } from "../../store/api/flavorsApi";
import { useGetInventoryQuery } from "../../store/api/inventoryApi";
import ReorderLevelCell from "../inventory/ReorderLevelCell";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import { SettingCell, SettingListSkeleton, SettingRow } from "./SettingRow";

const SIZES: ApiBottleSize[] = ["Small", "Large"];

function BlendTag() {
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 ml-1 text-[10px] font-semibold uppercase tracking-wide align-middle"
      style={{ background: C.brandSoft, color: C.brandInk, border: `1px solid ${C.brandLine}` }}
    >
      Blend
    </span>
  );
}

const flavorDetail = (flavor: FlavorDto) =>
  isMultiFruit(flavor)
    ? "Pulps are chosen at each production"
    : flavor.pulpName
      ? `Uses ${flavor.pulpName}`
      : "Single fruit";

/** Every flavor, with the bottle stock to reorder at. */
export default function FlavorList() {
  const flavorsQuery = useGetFlavorsQuery();
  /* a flavor's reorder levels are set on its two finished-goods lines */
  const inventoryQuery = useGetInventoryQuery();

  if (!flavorsQuery.data) {
    return flavorsQuery.isError && !flavorsQuery.isFetching ? (
      <ErrorState
        message={getApiLoadErrorMessage(flavorsQuery.error, "Flavors could not be loaded.")}
        onRetry={() => flavorsQuery.refetch()}
      />
    ) : (
      <SettingListSkeleton label="Loading flavors" />
    );
  }
  if (flavorsQuery.data.length === 0) return <EmptyState message="No flavors yet." />;

  return (
    <ul>
      {flavorsQuery.data.map((f) => (
        <SettingRow
          key={f.id}
          name={
            <>
              {f.name} {isMultiFruit(f) && <BlendTag />}
            </>
          }
          detail={flavorDetail(f)}
        >
          {SIZES.map((size) => {
            const item = inventoryQuery.data?.items.find(
              (i) => i.flavorId === f.id && i.bottleSize === size,
            );
            return (
              <SettingCell key={size} label={`${size} reorder level`}>
                {item ? (
                  <ReorderLevelCell item={item} />
                ) : inventoryQuery.isLoading ? (
                  <Skeleton className="h-4 w-20" />
                ) : (
                  <span style={{ color: C.ink400 }}>—</span>
                )}
              </SettingCell>
            );
          })}
        </SettingRow>
      ))}
    </ul>
  );
}
