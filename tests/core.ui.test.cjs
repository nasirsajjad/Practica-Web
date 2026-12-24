/** @jest-environment jsdom */
const React = require("react");
const { render, screen, fireEvent } = require("@testing-library/react");
const { Field, Select, Clock } = require("../frontend/src/core");
test("registration field rejects short passwords", () => {
  render(
    React.createElement(Field, {
      name: "pass",
      type: "password",
      label: "Password",
      minLength: 10,
    }),
  );
  const input = screen.getByLabelText("Password");
  expect(input.required).toBe(true);
  expect(input.minLength).toBe(10);
  expect(input.checkValidity()).toBe(false);
});
test("select changes subject", () => {
  const onChange = jest.fn();
  render(
    React.createElement(Select, {
      items: ["Physics", "Optics"],
      label: "Subject",
      value: "Physics",
      onChange,
    }),
  );
  fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Optics" },
  });
  expect(onChange).toHaveBeenCalledWith("Optics");
});
test("clock formatting", () => {
  render(React.createElement(Clock, { seconds: 65 }));
  expect(screen.getByText("1:05")).toBeTruthy();
});
