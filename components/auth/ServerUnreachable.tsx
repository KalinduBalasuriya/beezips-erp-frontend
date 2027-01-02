import Image from "next/image";
import { C } from "../../lib/theme";
import { useAppDispatch } from "../../store/hooks";
import { restoreSession } from "../../store/thunks/authThunks";
import { ErrorState } from "../ui/States";

/** Full page shown when the saved session could not be checked. The user is
 *  still logged in as far as anyone knows, so this offers a retry, not a login. */
export default function ServerUnreachable() {
  const dispatch = useAppDispatch();
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 px-5"
      style={{ background: C.surface }}
    >
      <Image src="/logo.png" alt="" width={56} height={56} unoptimized loading="eager" />
      <div className="w-full max-w-sm">
        <ErrorState
          message="Could not reach the server. Try again."
          onRetry={() => dispatch(restoreSession())}
        />
      </div>
    </div>
  );
}
