import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import HomePage from "../src/app/page";

test("home page has one heading and marks each language for screen readers", () => {
  const html = renderToStaticMarkup(<HomePage />);
  expect(html.match(/<h1/g)).toHaveLength(1);
  expect(html).toContain('<li lang="mr">मराठी</li>');
});
