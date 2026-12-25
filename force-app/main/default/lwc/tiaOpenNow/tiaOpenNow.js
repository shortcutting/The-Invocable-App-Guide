import { LightningElement, api } from "lwc";
import isWithin from "@salesforce/apex/I1.SystemBusinessHoursIsWithinaee5c.callAuraEnabled";
import nextStartDate from "@salesforce/apex/I1.SystemBusinessHoursNextStartDate6407f.callAuraEnabled";

/** Shows if the team is available now and, if not, when it is available again. */
export default class TiaOpenNow extends LightningElement {
    /** ID of the business hours, set it in Lightning App Builder */
    @api businessHoursId;
    isOpen;
    opensAt;
    errorMessage;

    async connectedCallback() {
        // both methods have the same inputs, every method takes and returns a list
        const inputs = [
            {
                businessHoursId: this.businessHoursId,
                targetDate: new Date().toISOString()
            }
        ];
        try {
            const [[open], [next]] = await Promise.all([
                isWithin({ inputs }),
                nextStartDate({ inputs })
            ]);
            this.isOpen = open.result;
            this.opensAt = next.result;
        } catch (error) {
            this.errorMessage = error.body?.message ?? error.message;
        }
    }

    get isClosed() {
        return this.isOpen === false;
    }
}
