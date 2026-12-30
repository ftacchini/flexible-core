import "reflect-metadata";
import "jasmine";
import { FlexibleParametersExtractor } from "../../../../src/engine/pipeline/parameters-extractor";
import { SingleValueRouter } from "../../../../src/engine/routing/single-value-router";
import { FlexibleExtractor } from "../../../../src/extension-points/routing/extractor.interface";
import { FlexibleEvent } from "../../../../src/extension-points/event-source/event";
import { FlexibleResponse } from "../../../../src/extension-points/event-source/response";

function valueAt(index: number): FlexibleExtractor {
    return { staticRouting: {}, extractValue: async () => `value-${index}` } as any;
}

describe("FlexibleParametersExtractor", () => {
    const event: FlexibleEvent = { eventType: "test", data: {}, routeData: {} };
    const response: FlexibleResponse = { responseStack: [], errorStack: [] };

    for (const count of [1, 2, 9, 10, 11, 12, 15, 25, 101]) {
        it(`extracts every one of ${count} parameters, in order`, async () => {
            const map: { [index: number]: SingleValueRouter<FlexibleExtractor> } = {};
            for (let i = 0; i < count; i++) map[i] = new SingleValueRouter(valueAt(i));
            const values = await new FlexibleParametersExtractor(map).extractParams(event, response, {}, {});
            expect(values).toEqual(Array.from({ length: count }, (_, i) => `value-${i}`));
        });
    }

    it("fills gaps with undefined up to the highest index", async () => {
        const map = { 0: new SingleValueRouter(valueAt(0)), 11: new SingleValueRouter(valueAt(11)) };
        const values = await new FlexibleParametersExtractor(map).extractParams(event, response, {}, {});
        expect(values.length).toBe(12);
        expect(values[0]).toBe("value-0");
        expect(values[11]).toBe("value-11");
        expect(values.slice(1, 11)).toEqual(Array(10).fill(undefined));
    });

    it("extracts nothing when there are no parameters", async () => {
        expect(await new FlexibleParametersExtractor({}).extractParams(event, response, {}, {})).toEqual([]);
    });
});
