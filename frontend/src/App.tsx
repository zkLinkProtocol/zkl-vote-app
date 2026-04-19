import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ListPage } from "./pages/List";
import { DetailPage } from "./pages/Detail";
import { CreatePage } from "./pages/Create";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ListPage />} />
        <Route path="/p/:id" element={<DetailPage />} />
        <Route path="/new" element={<CreatePage />} />
      </Route>
    </Routes>
  );
}
