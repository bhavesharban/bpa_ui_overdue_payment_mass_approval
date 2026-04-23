sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/ui/core/BusyIndicator",
  "sap/m/MessageBox",
  "overduepaymentapproval/model/formatter",
  "sap/ui/export/Spreadsheet"
], function (Controller, JSONModel, MessageToast, BusyIndicator, MessageBox, formatter,Spreadsheet) {
  "use strict";

  var that, gUserEmail, oPropModel;

  return Controller.extend("overduepaymentapproval.controller.Master", {

    formatter: formatter,
    gTaskId: null,
    gTaskContext: null,
    gFilters: null,

    onInit: function () {

      that = this;
      oPropModel = this.getOwnerComponent().getModel("oPropertyModel");

      this.getUserData();

      var oModel = new JSONModel({
        PaymentDetails: []
      });

      this.getView().setModel(oModel);

      // this.getMockJsonData();

      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("RouteMaster").attachPatternMatched(this._onRouteMatched, this);

    },

    _onRouteMatched: function () {
      this.byId("paymentTable").removeSelections(true);
      var filters = oPropModel.getProperty("/filters");

      if (filters) {
        this.onSearchTasks();
        this.byId("paymentTable").getBinding("items").refresh();
      }

    },
    getMockJsonData() {
      var aData = [
        { subject: "Priyank", dueDate: "Lad", createdAt: "Navsari", id: 2570 },
        { subject: "Anurag", dueDate: "Nikam", createdAt: "Mumbai", id: 2571 },
        { subject: "Anish", dueDate: "Jaishwar", createdAt: "Rabale", id: 2572 },
        { subject: "Nikhil", dueDate: "Shirke", createdAt: "Dombivali", id: 2573 },
        { subject: "Mamta", dueDate: "Parkar", createdAt: "Dadar", id: 2574 },
        { subject: "Rahul", dueDate: "Patel", createdAt: "Valsad", id: 2575 }
      ]
      var oModel = new JSONModel({
        PaymentDetails: aData

      });
      this.getView().setModel(oModel)
    },
    onExportPress: function () {

    var aData = this.getView().getModel().getProperty("/PaymentDetails");

    var aColumns = [
        { label: "Payment Request Details", property: "subject" },
        { label: "Due Date", property: "dueDate" },
        { label: "Task Id", property: "id" },
        { label: "Created At", property: "createdAt" },
        { label: "Recipient", property: "recipientUsers" }
    ];

    var oSettings = {
        workbook: {
            columns: aColumns
        },
        dataSource: aData,
        fileName: "OverduePayments.xlsx"
    };

    var oSheet = new sap.ui.export.Spreadsheet(oSettings);
    oSheet.build().finally(function () {
        oSheet.destroy();
    });

},
    getUserData: function () {
      BusyIndicator.show(0);
      var url = this._getRuntimeBaseURL() + "/user-api/attributes";

      $.ajax({
        url: url,
        type: "GET",
        contentType: "application/json",

        success: function (data) {
          BusyIndicator.hide();
          gUserEmail = data.email;
          that.getView().byId("recipientFilter").setText(gUserEmail);

          
        },

        error: function () {
          BusyIndicator.hide();
          MessageBox.error("Error while loading User Details");
        }
      });

    },

    getXCSRFToken: function () {
      var token = null;
      $.ajax({
        type: "GET",
        async: false,
        url: this._getRuntimeBaseURL() +
          "/sap_process_automation_service/public/spa/commons/v1/xsrf-token",

        headers: {
          "X-CSRF-Token": "Fetch"
        },

        success: function (data, status, xhr) {
          token = xhr.getResponseHeader("X-CSRF-Token");
        }
      });
      return token;

    },

    _getTaskList: function (filters) {

      BusyIndicator.show(0);

      var surl =
        "/sap_process_automation_service/public/workflow/rest/v1/task-instances" +
        "?$top=200&$skip=0" +
        "&$orderby=createdAt desc" +
        "&recipientUsers=" + gUserEmail +
        "&status=READY" +
        "&activityId=form_venPaymentApproval_1";

      if (filters) {

        var supplier = filters.supplier || "";
        var document = filters.document || "";
        var dueDateFrom = filters.dueDateFrom || "";
        var dueDateUpTo = filters.dueDateUpTo || "";
        // var recipientId = filters.recipientId || "";

        if (!supplier && !document) {
          MessageBox.error("Please enter either Supplier ID or Accounting Document.");
          BusyIndicator.hide();
          return;
        }

        if (supplier && !document) {
          surl += "&containsText=" + supplier;
        }

        if (document && !supplier) {
          surl += "&containsText=" + document;
        }

        if (supplier && document) {
          surl += "&containsText=" + document + " (" + supplier + ")";
        }

        if (dueDateFrom && dueDateUpTo) {
          surl += "&dueDateFrom=" + dueDateFrom + "&dueDateUpTo=" + dueDateUpTo;
        }
        // if(recipientId){
        //   surl += "&recipientUsers=" + dueDateFrom;
        // }

      }

      $.ajax({

        method: "GET",

        url: this._getRuntimeBaseURL() + surl,

        success: function (data) {

          BusyIndicator.hide();

          var oModel = that.getView().getModel();
          oModel.setProperty("/PaymentDetails", data);
          oModel.refresh(true);

          if (data && data.length > 0) {

            var firstTask = data[0];
            that.gTaskId = firstTask.id;

          } else {

            that.gTaskId = null;
            that.gTaskContext = null;
            that.getView().setModel(new JSONModel({}), "context");

          }

        },

        error: function () {

          BusyIndicator.hide();
          MessageBox.error("Error while fetching Task Instances.");

        }

      });

    },

    _refreshTaskList: function () {
      this._getTaskList(this.gFilters || {});
      oPropModel.setProperty("/showButtons", false);
    },

    onSearchTasks: function () {
      oPropModel.setProperty("/showButtons", false);
      var supplier = this.byId("supplierFilter").getValue() || "";
      var document = this.byId("docFilter").getValue() || "";
      var dueDate = this.byId("idDateRange").getValue() || "";
      // var recipientId = this.byId("recipientFilter").getValue() || "";

      var dueDateFrom = "";
      var dueDateUpTo = "";

      if (dueDate) {

        var arrayDueDate = dueDate.split(" - ");

        dueDateFrom = new Date(arrayDueDate[0] + " UTC").toISOString();
        dueDateUpTo = new Date(arrayDueDate[1] + " UTC").toISOString();

      }
    

      this.gFilters = {
        supplier: supplier,
        document: document,
        dueDateFrom: dueDateFrom,
        dueDateUpTo: dueDateUpTo
      };

      oPropModel.setProperty("/filters", this.gFilters);

      this._getTaskList(this.gFilters);

    },
    onClearFilters: function () {
      oPropModel.setProperty("/showButtons", false);
      this.byId("supplierFilter").setValue("");
      this.byId("docFilter").setValue("");

      this.getView().getModel().setProperty("/PaymentDetails", []);

      this.getView().setModel(new JSONModel({}), "context");

      this.gTaskId = null;
      this.gTaskContext = null;
      this.gFilters = null;
    },
    onTaskSelect: function (oEvent) {

      oPropModel.setProperty("/selectedTaskIds", []);

      var oTable = oEvent.getSource();
      var aSelectedItems = oTable.getSelectedItems();

      if (aSelectedItems.length === 0) {
        oPropModel.setProperty("/showButtons", false);
        return;
      }

      oPropModel.setProperty("/showButtons", true);
      var aTaskIds = [];
      aSelectedItems.forEach(function (oItem) {
        var oData = oItem.getBindingContext().getObject();
        aTaskIds.push(oData.id);
      });
      oPropModel.setProperty("/selectedTaskIds", aTaskIds);
    },
    onRowPress: function (oEvent) {
      var taskId = oEvent.getSource().getBindingContext().getObject().id;
      this.getOwnerComponent().getRouter().navTo("SecondPage", { Id: taskId });
      this.getView().getModel("layoutMod").setProperty("/layout", "TwoColumnsMidExpanded");

    },

    onApprovePress: async function () {
      var aTaskIds = oPropModel.getProperty("/selectedTaskIds");

      if (!aTaskIds || aTaskIds.length === 0) {
        MessageBox.error("No task selected.");
        return;
      }

      BusyIndicator.show(0);

      var token = this.getXCSRFToken();

      try {

        for (const taskId of aTaskIds) {

          var updatedContext = await this._getTaskContext(taskId);

          var payload = {
            decision: "approve",
            status: "COMPLETED",
            context: updatedContext
          };

          await $.ajax({

            type: "PATCH",

            url: this._getRuntimeBaseURL() +
              "/sap_process_automation_service/public/workflow/rest/v1/task-instances/" +
              taskId,

            headers: {
              "X-CSRF-Token": token,
              "Content-Type": "application/json"
            },

            data: JSON.stringify(payload)

          });

        }

        BusyIndicator.hide();

        MessageToast.show("Selected tasks approved successfully");

        this.byId("paymentTable").removeSelections(true);

        oPropModel.setProperty("/selectedTaskIds", []);
        oPropModel.setProperty("/showButtons", false);

        this._refreshTaskList();

      } catch (error) {

        BusyIndicator.hide();
        MessageBox.error("Error while approving tasks");
      }

    },

    _getTaskContext: function (taskId) {
      var that = this;
      return new Promise(function (resolve, reject) {
        $.ajax({
          type: "GET",
          url: that._getRuntimeBaseURL() +
            "/sap_process_automation_service/public/workflow/rest/v1/task-instances/" +
            taskId + "/context",
          success: function (data) {
            that.getView().setModel(new JSONModel(data), "context");
            resolve(data);
          },
          error: function (err) {
            reject(err);
          }

        });

      });

    },
    _getRuntimeBaseURL: function () {

      var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
      var appPath = appId.replaceAll(".", "/");
      return jQuery.sap.getModulePath(appPath);
    }

  });

});