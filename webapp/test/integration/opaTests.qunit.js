/* global QUnit */
QUnit.config.autostart = false;

sap.ui.require(["overduepaymentapproval/test/integration/AllJourneys"
], function () {
	QUnit.start();
});
