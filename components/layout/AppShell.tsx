"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { C, FONT_BODY } from "../../lib/theme";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import PurchaseForm from "../modals/PurchaseForm";
import ProductionForm from "../modals/ProductionForm";
import PulpExtractionForm from "../modals/PulpExtractionForm";
import IssueStockForm from "../modals/IssueStockForm";
import ExpenseForm from "../modals/ExpenseForm";
import IncomeForm from "../modals/IncomeForm";
import DistributorForm from "../modals/DistributorForm";
import FlavorForm from "../modals/FlavorForm";
import RawMaterialForm from "../modals/RawMaterialForm";
import ChangeRoleForm from "../modals/ChangeRoleForm";
import DeactivateUserDialog from "../modals/DeactivateUserDialog";
import EditUserForm from "../modals/EditUserForm";
import ResetPasswordForm from "../modals/ResetPasswordForm";
import UserForm from "../modals/UserForm";
import Toast from "../ui/Toast";
import type { ModalType } from "../../lib/types";
import type { RawMaterialCategory, UserDto } from "../../lib/api/types";
import { FORM_PERMISSIONS, usePermissions } from "../../lib/auth/permissions";
import { rawMaterialSavedMessage } from "../../lib/rawMaterials";

/** What a form opens with; most take no options. */
interface ModalOptions {
  /** raw material form: category to preselect */
  category?: RawMaterialCategory;
  /** raw material form: show the note that leads to the Add flavor form */
  offerFlavor?: boolean;
  /** the forms that act on one user: who; required there */
  user?: UserDto;
}

interface ModalControls {
  /** opens one of the shared Quick Action forms */
  open: (modal: Exclude<ModalType, null>, options?: ModalOptions) => void;
  /** whether the user may use that form; hide whatever opens it when not */
  canOpen: (modal: Exclude<ModalType, null>) => boolean;
  /** shows a short confirmation, for an action that needs no form */
  notify: (message: string) => void;
}

const ModalContext = createContext<ModalControls | null>(null);

/**
 * Lets any page open a Quick Action form.
 *
 * The forms live in the shell rather than in each page so that a single
 * instance is shared across routes — the dashboard's quick actions and the
 * "Add purchase" button on Purchasing open the very same dialog.
 */
export function useModals(): ModalControls {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useModals must be used inside AppShell");
  return ctx;
}

/**
 * Persistent application chrome: sidebar, topbar, shared dialogs and toast.
 *
 * This lives in the route-group layout, so navigating between pages swaps only
 * the page body — the sidebar keeps its scroll position and expanded groups
 * rather than remounting on every route change.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const permissions = usePermissions();
  const [requested, setModal] = useState<ModalType>(null);
  /* checked here as well, so no form opens for a user who cannot save it */
  const modal = requested && permissions[FORM_PERMISSIONS[requested]] ? requested : null;
  const [modalOptions, setModalOptions] = useState<ModalOptions>({});
  const [toast, setToast] = useState("");

  const closeModal = useCallback(() => setModal(null), []);
  const notify = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);
  const save = useCallback(
    (message: string) => {
      setModal(null);
      notify(message);
    },
    [notify],
  );

  const controls = useMemo<ModalControls>(
    () => ({
      open: (m, options = {}) => {
        setModal(m);
        setModalOptions(options);
      },
      canOpen: (m) => permissions[FORM_PERMISSIONS[m]],
      notify,
    }),
    [notify, permissions],
  );

  return (
    <ModalContext.Provider value={controls}>
      <div
        style={{
          background: C.surface,
          minHeight: "100vh",
          fontFamily: FONT_BODY,
        }}
      >
        <div className="flex">
          <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

          <main className="flex-1 min-w-0">
            <Topbar onOpenMenu={() => setMenuOpen(true)} />
            {children}
          </main>
        </div>

        {(modal === "purchase" || modal === "fixedAsset") && (
          <PurchaseForm
            initialKind={modal === "fixedAsset" ? "fixedAsset" : "rawMaterial"}
            onClose={closeModal}
            onSaved={(kind) =>
              save(
                kind === "fixedAsset"
                  ? "Machinery & equipment purchase saved"
                  : "Purchase saved and stock updated",
              )
            }
          />
        )}
        {modal === "production" && (
          <ProductionForm
            onClose={closeModal}
            onSaved={() => save("Production batch saved")}
          />
        )}
        {modal === "pulpExtraction" && (
          <PulpExtractionForm
            onClose={closeModal}
            onSaved={(result) =>
              save(
                `Pulp saved · ${result.pulpUnitCost.toLocaleString("en-LK", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}Rs per kg`,
              )
            }
          />
        )}
        {modal === "issue" && (
          <IssueStockForm
            onClose={closeModal}
            onSaved={(result) =>
              save(
                `Stock issued · ${result.totalAmount.toLocaleString("en-LK", {
                  maximumFractionDigits: 2,
                })}Rs`,
              )
            }
          />
        )}
        {modal === "expense" && (
          <ExpenseForm
            onClose={closeModal}
            onSaved={() => save("Expense recorded")}
          />
        )}
        {modal === "income" && (
          <IncomeForm
            onClose={closeModal}
            onSaved={(result) =>
              save(
                `Payment recorded · ${result.totalCredit.toLocaleString(
                  "en-LK",
                  {
                    maximumFractionDigits: 2,
                  },
                )}Rs credited`,
              )
            }
          />
        )}

        {modal === "distributor" && (
          <DistributorForm
            onClose={closeModal}
            onSaved={(name) => save(`${name} added`)}
          />
        )}

        {modal === "flavor" && (
          <FlavorForm
            onClose={closeModal}
            onSaved={(name) => save(`${name} flavor added`)}
          />
        )}

        {modal === "rawMaterial" && (
          <RawMaterialForm
            initialCategory={modalOptions.category}
            onAddFlavor={
              modalOptions.offerFlavor
                ? () => controls.open("flavor")
                : undefined
            }
            onClose={closeModal}
            onSaved={(created) => save(rawMaterialSavedMessage(created))}
          />
        )}

        {modal === "user" && (
          <UserForm
            onClose={closeModal}
            onSaved={(name) => save(`${name} can now log in`)}
          />
        )}

        {modal === "editUser" && modalOptions.user && (
          <EditUserForm
            user={modalOptions.user}
            onClose={closeModal}
            onSaved={(name) => save(`${name}'s details saved`)}
          />
        )}

        {modal === "changeRole" && modalOptions.user && (
          <ChangeRoleForm
            user={modalOptions.user}
            onClose={closeModal}
            onSaved={(role) =>
              save(`${modalOptions.user?.fullName}'s role is now ${role}`)
            }
          />
        )}

        {modal === "resetPassword" && modalOptions.user && (
          <ResetPasswordForm
            user={modalOptions.user}
            onClose={closeModal}
            onSaved={() =>
              save(`Password reset for ${modalOptions.user?.fullName}`)
            }
          />
        )}

        {modal === "deactivateUser" && modalOptions.user && (
          <DeactivateUserDialog
            user={modalOptions.user}
            onClose={closeModal}
            onSaved={() => save(`${modalOptions.user?.fullName} deactivated`)}
          />
        )}

        <Toast message={toast} />
      </div>
    </ModalContext.Provider>
  );
}
