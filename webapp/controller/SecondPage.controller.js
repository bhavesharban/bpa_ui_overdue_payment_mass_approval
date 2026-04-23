sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/ui/core/BusyIndicator",
  "sap/m/MessageBox",
  "overduepaymentapproval/model/formatter"
], function (Controller, JSONModel, MessageToast, BusyIndicator, MessageBox, formatter) {
  "use strict";
  var that, gUserEmail;
  return Controller.extend("overduepaymentapproval.controller.SecondPage", {
    formatter: formatter,
    gTaskId: null,
    gTaskContext: null,
    gFilters: null,

    onInit: function () {
      const oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("SecondPage").attachPatternMatched(this._onRouteMatched, this);
      that=this;

    },
    _onRouteMatched: function (oEvent) {
      this.gTaskId = oEvent.getParameter("arguments").Id;
      console.log("Fetched ID from URL:", this.gTaskId);
      this._getTaskContext(this.gTaskId);
    },
    onClosePage: function (oEvent) {
      var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
      oRouter.navTo("RouteMaster");
      this.getView().getModel("layoutMod").setProperty("/layout", "OneColumn");
    },
    getUserData: function () {
      BusyIndicator.show(0);
      var url = that._getRuntimeBaseURL() + "/user-api/attributes";
      return new Promise(function (resolve, reject) {
        $.ajax({
          url: url,
          type: 'GET',
          contentType: 'application/json',
          success: function (data, response) {
            gUserEmail = data.email;
            BusyIndicator.hide();
            // that.OnGetApi();
          },
          error: function (oError) {
            BusyIndicator.hide();
            that.getView().setBusy(false);
            MessageBox.error("Error while loading User Details");
          }
        });
      });
    },
    getXCSRFToken: function () {

      BusyIndicator.show(0);
      var token = null;
      jQuery.ajax({
        type: "GET",
        url:
          that._getRuntimeBaseURL() +
          "/sap_process_automation_service/public/spa/commons/v1/xsrf-token",
        method: "GET",
        async: false,
        headers: {
          "X-CSRF-Token": "Fetch",
        },
        success: function (odata, response, data, textStatus, jqXHR) {
          BusyIndicator.hide();
          var acs_token = data.getResponseHeader("X-CSRF-Token");
          console.log(acs_token);
          token = acs_token

          // return acs_token
        },
        error: function (error) {
          BusyIndicator.hide();
          // that.getView().setBusy(false);
          console.log(error);
        },
      });
      return token;
    },
    _refreshTaskList: function () {
      this._getTaskList(this.gFilters || {});
    },
    _getTaskContext: function (taskId) {

      var that = this;
      BusyIndicator.show(0);
      $.ajax({
        type: "GET",
        url: this._getRuntimeBaseURL() +
          "/sap_process_automation_service/public/workflow/rest/v1/task-instances/" +
          taskId + "/context",

        headers: {
          "Authorization": "Bearer " + this.getXCSRFToken()
        },

        success: function (data) {
          BusyIndicator.hide();
          that.getView().setModel(new JSONModel(data), "context");
          that.gTaskContext = data;
        }
      });
    },

    onApprovePress: function () {
      BusyIndicator.show(0);
      if (!this.gTaskId || !this.gTaskContext) {
        MessageBox.error("No task selected.");
        BusyIndicator.hide();
        return;
      }
      // var that = this;
      var updatedContext = this.getView().getModel("context").getData();
      var payload = {
        decision: "approve",
        status: "COMPLETED",
        context: updatedContext
      };

      BusyIndicator.show(0);
      var token = that.getXCSRFToken();
      $.ajax({
        type: "PATCH",
        url: this._getRuntimeBaseURL() +
          "/sap_process_automation_service/public/workflow/rest/v1/task-instances/" +
          this.gTaskId,
        contentType: "application/json",
        headers: {
          "X-CSRF-Token": token,
          "Content-Type": "application/json"
        },
        data: JSON.stringify(payload),

        success: function () {

          BusyIndicator.hide();
          MessageToast.show("Task Approved Successfully");

          that.gTaskId = null;
          that.gTaskContext = null;
          that.onClosePage();

          // that._refreshTaskList();
        },

        error: function (error) {
          BusyIndicator.hide();
          console.log(error)
          MessageBox.error("Error while approving task.");
        }
      });
    },

    onRejectPress: function () {

      if (!this.gTaskId || !this.gTaskContext) {
        MessageBox.error("No task selected.");
        return;
      }

      var that = this;
      var updatedContext = this.getView().getModel("context").getData();
      var payload = {
        decision: "reject",
        status: "COMPLETED",
        context: updatedContext
      };
      console.log(updatedContext);
      BusyIndicator.show(0);
      var token = that.getXCSRFToken()
      $.ajax({
        type: "PATCH",
        url: this._getRuntimeBaseURL() +
          "/sap_process_automation_service/public/workflow/rest/v1/task-instances/" +
          this.gTaskId,
        contentType: "application/json",
        headers: {
          "X-CSRF-Token": token,
          "Content-Type": "application/json"
        },
        data: JSON.stringify(payload),

        success: function () {

          BusyIndicator.hide();
          MessageToast.show("Task Rejected Successfully");

          that.gTaskId = null;
          that.gTaskContext = null;

          that._refreshTaskList();
        },

        error: function () {
          BusyIndicator.hide();
          MessageBox.error("Error while rejecting task.");
        }
      });
    },
    handleFullScreen: function () {
      var layout= this.getView().getModel("layoutMod").getProperty("/layout");
      if(layout==="TwoColumnsMidExpanded"){
        this.getView().getModel("layoutMod").setProperty("/layout", "MidColumnFullScreen");
        this.getView().byId("idScreenSizeBtn").setIcon("sap-icon://exit-full-screen");

      }
      else{
        this.getView().getModel("layoutMod").setProperty("/layout", "TwoColumnsMidExpanded");
        this.getView().byId("idScreenSizeBtn").setIcon("sap-icon://full-screen");
      }
			this.bFocusFullScreenButton = true;
			// var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/fullScreen");
      // this.oRouter.navTo("SecondPage", {Id: this.gTaskId});
		},
		handleExitFullScreen: function () {
			this.bFocusFullScreenButton = true;
			// var sNextLayout = this.oModel.getProperty("/actionButtonsInfo/midColumn/exitFullScreen");
			// this.oRouter.navTo("SecondPage", {Id: this.gTaskId});
      this.getView().getModel("layoutMod").setProperty("/layout", "TwoColumnsMidExpanded");
		},
    _getRuntimeBaseURL: function () {

      var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
      var appPath = appId.replaceAll(".", "/");

      return jQuery.sap.getModulePath(appPath);
    }
  });
});