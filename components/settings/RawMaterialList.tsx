import { getApiLoadErrorMessage } from "../../lib/api/errors";
import { useGetInventoryQuery } from "../../store/api/inventoryApi";
import CategorySelect from "../inventory/CategorySelect";
import ReorderLevelCell from "../inventory/ReorderLevelCell";
import { EmptyState, ErrorState } from "../ui/States";
import { SettingCell, SettingListSkeleton, SettingRow } from "./SettingRow";

/** Every raw material, with its category and the stock to reorder at. */
export default function RawMaterialList() {
  const { data, isError, isFetching, error, refetch } = useGetInventoryQuery();

  if (!data) {
    return isError && !isFetching ? (
      <ErrorState
        message={getApiLoadErrorMessage(error, "Raw materials could not be loaded.")}
        onRetry={() => refetch()}
      />
    ) : (
      <SettingListSkeleton label="Loading raw materials" />
    );
  }

  const materials = data.items.filter((i) => i.itemType === "RawMaterial");
  if (materials.length === 0) return <EmptyState message="No raw materials yet." />;

  return (
    <ul>
      {materials.map((m) => (
        <SettingRow key={m.key} name={m.name} detail={`Measured in ${m.unit}`}>
          <SettingCell label="Category">
            <CategorySelect item={m} />
          </SettingCell>
          <SettingCell label="Reorder level">
            <ReorderLevelCell item={m} />
          </SettingCell>
        </SettingRow>
      ))}
    </ul>
  );
}
