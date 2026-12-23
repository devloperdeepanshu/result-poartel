import { act, fireEvent, render, screen } from "@testing-library/react";
import CareWindowCard from "./CareWindowCard";
import { CARE_CARD_DISMISSED_KEY } from "../config/careWindow";

describe("CareWindowCard", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("renders required copy and amber state before 9:00 PM IST expiry", () => {
    jest.setSystemTime(new Date("2026-12-24T20:59:00+05:30"));

    render(<CareWindowCard enabled={true} />);

    const card = screen.getByRole("region", {
      name: /care and priority window status/i,
    });
    expect(card).toHaveAttribute("data-status", "active");
    expect(card).toHaveClass("border-l-amber-600");

    expect(
      screen.getByText("Care & Priority Window ends on 24 Dec, 9:00 PM IST.")
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Hosting & database remain active for the 1-year term."
      )
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "After this window, peak-time/live maintenance, traffic-spike handling, security updates, and priority support are no longer included (moves to standard/unmanaged)."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Without active maintenance, high traffic may cause slowdowns or downtime, and ongoing security/compliance monitoring becomes the site owner's responsibility."
      )
    ).toBeInTheDocument();

    expect(screen.getByText("Renew Plan")).toBeInTheDocument();
    expect(screen.getByText("Monthly Care")).toBeInTheDocument();
    expect(screen.getByText("₹2,000/mo")).toBeInTheDocument();
    expect(screen.getByText("Annual Lock")).toBeInTheDocument();
    expect(screen.getByText("₹18,000–₹20,000/yr")).toBeInTheDocument();
    expect(
      screen.getByText("(12-month coverage + rate lock)")
    ).toBeInTheDocument();
  });

  test("switches to muted red state after 9:00 PM IST when unrenewed", () => {
    jest.setSystemTime(new Date("2026-12-24T20:59:55+05:30"));

    render(<CareWindowCard enabled={true} isRenewed={false} />);

    const card = screen.getByRole("region", {
      name: /care and priority window status/i,
    });
    expect(card).toHaveAttribute("data-status", "active");

    act(() => {
      jest.advanceTimersByTime(6000);
    });

    expect(card).toHaveAttribute("data-status", "expired");
    expect(card).toHaveClass("border-l-rose-700");
    expect(screen.getByText("Care Window Ended")).toBeInTheDocument();
  });

  test("is hidden when disabled via toggle or already renewed", () => {
    jest.setSystemTime(new Date("2026-12-24T22:00:00+05:30"));

    const { rerender } = render(<CareWindowCard enabled={false} />);
    expect(
      screen.queryByRole("region", { name: /care and priority window status/i })
    ).not.toBeInTheDocument();

    rerender(<CareWindowCard enabled={true} isRenewed={true} />);
    expect(
      screen.queryByRole("region", { name: /care and priority window status/i })
    ).not.toBeInTheDocument();
  });

  test("dismisses for the current session and stays hidden on remount", () => {
    jest.setSystemTime(new Date("2026-12-24T12:00:00+05:30"));

    const { unmount } = render(<CareWindowCard enabled={true} />);

    fireEvent.click(
      screen.getByRole("button", { name: /dismiss care window notice/i })
    );

    expect(window.sessionStorage.getItem(CARE_CARD_DISMISSED_KEY)).toBe("true");
    expect(
      screen.queryByRole("region", { name: /care and priority window status/i })
    ).not.toBeInTheDocument();

    unmount();

    render(<CareWindowCard enabled={true} />);
    expect(
      screen.queryByRole("region", { name: /care and priority window status/i })
    ).not.toBeInTheDocument();
  });
});
