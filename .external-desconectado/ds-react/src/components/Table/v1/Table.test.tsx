import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import {
  Table,
  TableThead,
  TableTbody,
  TableTfoot,
  TableTr,
  TableTh,
  TableTd,
  TableCaption,
} from "./Table";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Table v1", () => {
  it("renders table with head, body and foot", () => {
    wrap(
      <Table>
        <TableThead>
          <TableTr>
            <TableTh variant="primary">Name</TableTh>
            <TableTh variant="primary">Value</TableTh>
          </TableTr>
        </TableThead>
        <TableTbody>
          <TableTr>
            <TableTd>Row 1</TableTd>
            <TableTd>100</TableTd>
          </TableTr>
        </TableTbody>
        <TableTfoot>
          <TableTr>
            <TableTh variant="primary">Total</TableTh>
            <TableTd>100</TableTd>
          </TableTr>
        </TableTfoot>
      </Table>,
    );
    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.getByText("Row 1")).toBeTruthy();
    expect(screen.getByText("Total")).toBeTruthy();
  });

  it("applies font-sans class to root", () => {
    const { container } = wrap(
      <Table>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const table = container.querySelector("table");
    expect(table?.className).toContain("font-sans");
  });

  it("applies row border class to tr", () => {
    const { container } = wrap(
      <Table>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const trs = container.querySelectorAll("tr");
    expect(trs[0]?.className).toContain("border-b");
    expect(trs[0]?.className).toContain("border-primary/5");
  });

  it("primary variant on TableTh: applies text-primary to inner span", () => {
    const { container } = wrap(
      <Table>
        <TableThead>
          <TableTr>
            <TableTh variant="primary">Name</TableTh>
          </TableTr>
        </TableThead>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const span = container.querySelector("th span");
    expect(span?.className).toContain("text-primary");
  });

  it("secondary variant on TableTh: applies text-secondary to inner span", () => {
    const { container } = wrap(
      <Table>
        <TableThead>
          <TableTr>
            <TableTh variant="secondary">Name</TableTh>
          </TableTr>
        </TableThead>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const span = container.querySelector("th span");
    expect(span?.className).toContain("text-secondary");
  });

  it("TableTh without variant: applies holographic header styles", () => {
    const { container } = wrap(
      <Table>
        <TableTbody>
          <TableTr>
            <TableTh>Label</TableTh>
            <TableTd>Value</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const th = container.querySelector("th");
    expect(th?.className).toContain("uppercase");
    expect(th?.className).toContain("font-semibold");
    expect(th?.className).not.toContain("text-primary");
    const span = container.querySelector("th span");
    expect(span?.className).toContain("text-primary-muted");
  });

  it("TableThead with variant: sets data-tmog-variant attribute", () => {
    const { container } = wrap(
      <Table>
        <TableThead variant="danger">
          <TableTr>
            <TableTh>Name</TableTh>
          </TableTr>
        </TableThead>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const thead = container.querySelector("thead");
    expect(thead?.getAttribute("data-tmog-variant")).toBe("danger");
  });

  it("selected TableTr sets data-selected and aria-selected", () => {
    const { container } = wrap(
      <Table>
        <TableTbody>
          <TableTr selected>
            <TableTd>Selected</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const tr = container.querySelector("tr");
    expect(tr?.getAttribute("data-selected")).toBe("true");
    expect(tr?.getAttribute("aria-selected")).toBe("true");
  });

  it("primary variant on TableTd: applies text-primary", () => {
    const { container } = wrap(
      <Table>
        <TableTbody>
          <TableTr>
            <TableTd variant="primary">2.4.0</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const td = container.querySelector("td");
    expect(td?.className).toContain("text-primary");
  });

  it("renders caption when TableCaption is used", () => {
    wrap(
      <Table>
        <TableCaption>Footer note</TableCaption>
        <TableTbody>
          <TableTr>
            <TableTd>Cell</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    expect(screen.getByText("Footer note")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Table aria-label="Test table">
        <TableThead>
          <TableTr>
            <TableTh scope="col" variant="primary">
              Name
            </TableTh>
          </TableTr>
        </TableThead>
        <TableTbody>
          <TableTr>
            <TableTd>Alice</TableTd>
          </TableTr>
        </TableTbody>
      </Table>,
    );
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});
