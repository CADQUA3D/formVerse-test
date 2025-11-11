import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Coins } from "lucide-react";

interface InsufficientCreditsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requiredCredits: number;
  currentCredits: number;
  featureName: string;
}

export function InsufficientCreditsModal({
  open,
  onOpenChange,
  requiredCredits,
  currentCredits,
  featureName,
}: InsufficientCreditsModalProps) {
  const shortfall = requiredCredits - currentCredits;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-black/95 backdrop-blur-xl border border-white/10">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-full bg-red-500/10 border border-red-500/20">
              <Coins className="w-6 h-6 text-red-400" />
            </div>
            <AlertDialogTitle className="text-2xl text-white">
              Insufficient Credits
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-white/60 text-base space-y-3">
            <p>
              You need <span className="text-cyan-400 font-semibold">{requiredCredits} credits</span> to use{" "}
              <span className="text-white font-medium">{featureName}</span>.
            </p>
            <p>
              Current balance: <span className="text-white font-semibold">{currentCredits} credits</span>
            </p>
            <p>
              You need <span className="text-red-400 font-semibold">{shortfall} more credits</span>.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-white/5 text-white border-white/10 hover:bg-white/10">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white border-0">
            Buy Credits (Coming Soon)
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
