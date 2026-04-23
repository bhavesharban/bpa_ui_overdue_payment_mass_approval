sap.ui.define([
    "sap/ui/core/UIComponent",
    "overduepaymentapproval/model/models",
    "sap/ui/model/json/JSONModel"
], (UIComponent, models,JSONModel) => {
    "use strict";

    return UIComponent.extend("overduepaymentapproval.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");
            this.setModel(new JSONModel({layout:"OneColumn"}),"layoutMod")
            this.setModel(models.createPropertyModel(), "oPropertyModel");


            // enable routing
            this.getRouter().initialize();
        }
    });
});