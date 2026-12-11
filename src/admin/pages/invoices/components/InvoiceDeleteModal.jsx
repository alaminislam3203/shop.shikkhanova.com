import React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/admin/components/ui/dialog";
import { Button } from "@/admin/components/ui/button";

export default function InvoiceDeleteModal({
  open,
  onOpenChange,
  invoiceToDelete,
  onConfirm,
  isDeleting,
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("invoices.deleteInvoice", "Delete Invoice")}</DialogTitle>
          <DialogDescription>
            {t("invoices.deleteInvoiceConfirm", "Are you sure you want to delete invoice")}{" "}
            <span className="font-bold text-gray-900 dark:text-white">
              #{invoiceToDelete?.id}
            </span>
            ? {t("invoices.cannotBeUndone", "This action cannot be undone.")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            {t("common.cancel", "Cancel")}
          </Button>
          <Button variant="destructive" disabled={isDeleting} onClick={onConfirm}>
            {isDeleting ? t("common.deleting", "Deleting...") : t("invoices.deleteInvoice", "Delete Invoice")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
