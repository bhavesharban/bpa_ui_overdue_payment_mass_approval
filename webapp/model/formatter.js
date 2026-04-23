jQuery.sap.declare("overduepaymentapproval.model.formatter");

overduepaymentapproval.model.formatter = {
    getNullDetails : function (sValue){
		if(sValue !== "" && sValue !== null && sValue !== undefined){
			return sValue;
		} else {
			return "NA";
		}
	},
	getDueDateDiffState: function (sDueDate) {
    if (!sDueDate) {
        return "None"
    }
    var oToday = new Date();
    oToday.setHours(0, 0, 0, 0);

    var oDueDate = new Date(sDueDate);
    oDueDate.setHours(0, 0, 0, 0);

    var iDiffTime = oDueDate.getTime() - oToday.getTime();
    var iDiffDays = Math.ceil(iDiffTime / (1000 * 60 * 60 * 24));

    if (iDiffDays < 0) {
        return "Error"
		};
    if (iDiffDays === 0) {
        return "Warning"
	}
    return "Information"
},
getDueDateDiffText: function (sDueDate) {
    if (!sDueDate) {
        return "0"
    }
    var oToday = new Date();
    oToday.setHours(0, 0, 0, 0);

    var oDueDate = new Date(sDueDate);
    oDueDate.setHours(0, 0, 0, 0);

    var iDiffTime = oDueDate.getTime() - oToday.getTime();
    var iDiffDays = Math.ceil(iDiffTime / (1000 * 60 * 60 * 24));

    if (iDiffDays < 0) {
        this.getView().getModel('context').setProperty('/process_details/approval_status',"OverDue");
        return "OverDue"
		};
    if (iDiffDays === 0) {
        this.getView().getModel('context').setProperty('/process_details/approval_status',"Due");
        return "Due"
	}
    if(iDiffDays > 0){
    var diffDays=iDiffDays.toString() + " Days Remaining"
    this.getView().getModel('context').setProperty('/process_details/approval_status',diffDays);
    return diffDays;
    }
},
formatDate(sDate){
    if(!sDate){
        return "";
    }
    var diffDayDate= sDate.split("T")
    var onlyDate=diffDayDate[0];

      // sDate = "2025-11-28"
            var parts = onlyDate.split("-"); // ["2025", "11", "28"]
            var year = parts[0];
            var month = parts[1];
            var day = parts[2];
            return day + "/" + month + "/" + year;
}
}
