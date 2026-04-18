import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TablePagination from "../TablePagination";

describe("TablePagination", () => {
  const defaultProps = {
    currentPage: 1,
    totalItems: 100,
    pageSize: 10,
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
  };

  beforeEach(() => {
    defaultProps.onPageChange.mockReset();
    defaultProps.onPageSizeChange.mockReset();
  });

  it("renders pagination info correctly", () => {
    render(<TablePagination {...defaultProps} />);

    expect(screen.getByText("1-10 of 100")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 10")).toBeInTheDocument();
  });

  it("disables previous buttons on first page", () => {
    render(<TablePagination {...defaultProps} />);

    const buttons = screen.getAllByRole("button");
    // First two buttons are "go to first" and "go to previous"
    expect(buttons[0]).toBeDisabled();
    expect(buttons[1]).toBeDisabled();
  });

  it("enables next buttons when not on last page", () => {
    render(<TablePagination {...defaultProps} />);

    const buttons = screen.getAllByRole("button");
    // Last two buttons are "go to next" and "go to last"
    expect(buttons[2]).not.toBeDisabled();
    expect(buttons[3]).not.toBeDisabled();
  });

  it("disables next buttons on last page", () => {
    render(<TablePagination {...defaultProps} currentPage={10} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons[2]).toBeDisabled(); // Next
    expect(buttons[3]).toBeDisabled(); // Last
  });

  it("calls onPageChange when next button is clicked", () => {
    render(<TablePagination {...defaultProps} />);

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[2]); // Next button

    expect(defaultProps.onPageChange).toHaveBeenCalledWith(2);
  });

  it("calls onPageChange when previous button is clicked", () => {
    render(<TablePagination {...defaultProps} currentPage={3} />);

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[1]); // Previous button

    expect(defaultProps.onPageChange).toHaveBeenCalledWith(2);
  });

  it("calls onPageChange(1) when first page button is clicked", () => {
    render(<TablePagination {...defaultProps} currentPage={5} />);

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[0]); // First page button

    expect(defaultProps.onPageChange).toHaveBeenCalledWith(1);
  });

  it("calls onPageChange(totalPages) when last page button is clicked", () => {
    render(<TablePagination {...defaultProps} currentPage={5} />);

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[3]); // Last page button

    expect(defaultProps.onPageChange).toHaveBeenCalledWith(10);
  });

  it("shows correct range for middle page", () => {
    render(<TablePagination {...defaultProps} currentPage={3} />);

    expect(screen.getByText("21-30 of 100")).toBeInTheDocument();
  });

  it("shows correct range for last page with partial items", () => {
    render(<TablePagination {...defaultProps} currentPage={10} totalItems={95} />);

    expect(screen.getByText("91-95 of 95")).toBeInTheDocument();
  });

  it("handles zero total items", () => {
    render(<TablePagination {...defaultProps} totalItems={0} />);

    expect(screen.getByText("0-0 of 0")).toBeInTheDocument();
  });

  it("shows Rows per page label", () => {
    render(<TablePagination {...defaultProps} />);

    expect(screen.getByText("Rows per page:")).toBeInTheDocument();
  });
});
