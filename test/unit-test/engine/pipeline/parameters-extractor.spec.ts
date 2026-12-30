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
        // {2, 10}: as strings "2" sorts after "10", so the old code stopped at index 2.
        const map = { 2: new SingleValueRouter(valueAt(2)), 10: new SingleValueRouter(valueAt(10)) };
        const values = await new FlexibleParametersExtractor(map).extractParams(event, response, {}, {});
        expect(values.length).toBe(11);
        expect(values[2]).toBe("value-2");
        expect(values[10]).toBe("value-10");
        expect(values.filter((v) => v === undefined).length).toBe(9);
    });

    it("extracts nothing when there are no parameters", async () => {
        expect(await new FlexibleParametersExtractor({}).extractParams(event, response, {}, {})).toEqual([]);
    });
});
