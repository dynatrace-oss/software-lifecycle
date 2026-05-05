import { AppHeader as Header } from "@dynatrace/strato-components-preview/layouts";
import React from "react";
import { useIntl } from "react-intl";
import { NavLink } from "react-router-dom";
import { appNameMessage } from "./messages";

const AppHeader: React.FC = () => {
  const intl = useIntl();

  return (
    <Header>
      {/* Nav Items in App Header */}
      {/* Updated names: https://developer.dynatracelabs.com/design/components-preview/layouts/AppHeader/#note-updated-navigation-component-names */}
      <Header.Navigation>
        <Header.Logo
          as={NavLink}
          to="/"
          appName={appNameMessage.defaultMessage}
        ></Header.Logo>
        <Header.NavigationItem as={NavLink} to="/">
          {intl.formatMessage({
            defaultMessage: "Coverage",
            id: "gOE1SbR6TfxuiYoo",
          })}
        </Header.NavigationItem>
        <Header.NavigationItem as={NavLink} to="/process-versions">
          {intl.formatMessage({
            defaultMessage: "Software Versions",
            id: "QuouvCjAWSyHpefH",
          })}
        </Header.NavigationItem>
        <Header.NavigationItem as={NavLink} to="/os-versions">
          {intl.formatMessage({
            defaultMessage: "OS Versions",
            id: "o/PLjopU3TkTIxpq",
          })}
        </Header.NavigationItem>
        <Header.NavigationItem as={NavLink} to="/eol-data">
          {intl.formatMessage({
            defaultMessage: "EoL Data",
            id: "Daqh3N/H26jPayJi",
          })}
        </Header.NavigationItem>

        <Header.NavigationItem as={NavLink} to="/query">
          {intl.formatMessage({
            defaultMessage: "Query",
            id: "phi0vo06xyVF8whf",
          })}
        </Header.NavigationItem>
      </Header.Navigation>
    </Header>
  );
};

export default AppHeader;
