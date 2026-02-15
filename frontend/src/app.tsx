import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { Page } from "./components/page";
import { RefundCreatePage } from "./pages/refund-create";
import { RefundDetailPage } from "./pages/refund-detail";
import { RefundListPage } from "./pages/refund-list";
import { NotFoundPage } from "./pages/not-found";
 
export function App(): JSX.Element {
  return (
    <Page>
      <Routes>
        <Route path="/" element={<Navigate to="/refunds" replace />} />
        <Route path="/refunds" element={<RefundListPage />} />
        <Route path="/refunds/new" element={<RefundCreatePage />} />
        <Route path="/refunds/:id" element={<RefundDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Page>
  );
}
