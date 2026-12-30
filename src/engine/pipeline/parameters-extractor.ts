import { FlexibleExtractor } from "../../extension-points/routing/extractor.interface";
import { FlexibleEvent } from "../../extension-points/event-source/event";
import { FlexibleRouter } from "../../extension-points/routing/router.interface";
import { UndefinedValue } from "../../built-ins/extractors/undefined-value";
import { SingleValueRouter } from "../routing/single-value-router";
import { FlexibleResponse } from "../../extension-points/event-source/response";

export class FlexibleParametersExtractor {

    private extractorRouters: FlexibleRouter<FlexibleExtractor>[] = [];

    constructor(extractorRoutersMap: {
        [paramIndex: number]: FlexibleRouter<FlexibleExtractor>
    }) {
        // Indexes compared as numbers: as strings, "9" sorts after "10" and every parameter
        // from the 11th on would never be extracted.
        const last = Math.max(-1, ...Object.keys(extractorRoutersMap).map((key) => parseInt(key, 10)));
        for(let i = 0; i <= last; i++) {
            this.extractorRouters.push(extractorRoutersMap[i] || (extractorRoutersMap[i] = new SingleValueRouter(new UndefinedValue())))
        }
    }

    public async extractParams(
        event: FlexibleEvent,
        response: FlexibleResponse,
        filterBinnacle: { [key: string]: string },
        contextBinnacle: { [key: string]: any }
    ): Promise<any[]> {
       return Promise.all(this.extractorRouters.map(async router => {
            // Get routed extractors from the router
            const routedExtractors = await router.getEventResources(event);
            
            // Use the first extractor if available
            if (routedExtractors.length > 0) {
                const extractor = routedExtractors[0].getResource();
                return extractor.extractValue(event, response, filterBinnacle, contextBinnacle);
            }
            
            // If no extractor found, return undefined
            return undefined;
        }));
    }

}
