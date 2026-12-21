import "#elements/forms/HorizontalFormElement";
import { dateTimeLocal } from "#common/temporal";

import { serializeForm } from "#elements/forms/serialization";

import { afterEach, expect, it } from "vitest";
import { cdp } from "vitest/browser";

afterEach(async () => {
    await cdp().send("Emulation.setTimezoneOverride", { timezoneId: "" });
});

it.each(["Europe/Berlin", "America/Chicago", "UTC"])(
    "round-trips local dates in %s",
    async (timezoneId) => {
        await cdp().send("Emulation.setTimezoneOverride", { timezoneId });

        const field = document.createElement("ak-form-element-horizontal");
        const input = document.createElement("input");
        input.name = "expires";
        field.append(input);
        const expires = () => serializeForm<{ expires?: Date }>([field]).expires;

        for (const type of ["datetime-local", "text"]) {
            input.type = type;

            if (type === "text") input.dataset.type = "datetime-local";

            for (const month of [0, 6]) {
                const date = new Date(2026, month, 22, 10, 30);
                input.value = `2026-0${month + 1}-22T10:30`;
                expect.soft(dateTimeLocal(date)).toBe(input.value);
                expect.soft(expires()).toEqual(date);
                input.value = dateTimeLocal(expires());
                expect.soft(expires()).toEqual(date);
            }

            for (const original of [
                new Date("2026-10-25T01:30:00Z"), // Second 02:30 in Berlin
                new Date("2026-11-01T07:30:00Z"), // Second 01:30 in Chicago
                new Date(2026, 11, 22, 10, 30, 45, 123),
            ]) {
                input.dataset.originalDate = original.toISOString();
                input.value = dateTimeLocal(original);
                expect.soft(expires()).toEqual(original);
            }

            input.value = "2026-12-22T10:31";
            expect.soft(expires()).toEqual(new Date(2026, 11, 22, 10, 31));
            input.value = "";
            expect.soft(expires()).toBeUndefined();
            input.value = "invalid";
            expect.soft(expires()).toBeUndefined();
        }
    },
);
