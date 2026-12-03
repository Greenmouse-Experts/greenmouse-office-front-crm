import { createFileRoute } from "@tanstack/react-router";
import CategoryPage from "./-components/CategoryPage";

export const Route = createFileRoute("/tenant/products/categories/")({
  component: () => <CategoryPage type="product" />,
});
