import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchBar from "./SearchBar";
import { baseURL } from "../baseURL";
import ReusableTable from "./ReusableTable";

const columns = [
  { id: "FILE_NAME", label: "File Name" },
  { id: "VOUCHER_NAME", label: "Document Type" },
  { id: "SUBMITTED_BY", label: "Submitted By" },
  { id: "PROGRESS", label: "Signatures" },
  { id: "REMARKS", label: "Remarks" },
];

const ApprovedFiles = () => {
  const [data, setData] = useState([]);
  const navigate = useNavigate();

  const actions = [
    {
      label: "View",
      color: "blue",
      handler: (row) => navigate(`/viewpdf/${row.FILE_ID}`),
    },
  ];

  const conditionalActions = (row) => {
    const availableActions = [];
    availableActions.push("View");
    return availableActions;
  };

  return (
    <div>
      <SearchBar
        endpoint={`${baseURL}/files/approvedfiles`}
        setData={setData}
        filterKeys={["FILE_NAME", "VOUCHER_NAME", "SUBMITTED_BY"]}
        placeholder="Search approved files by document or creator..."
      />
      <ReusableTable
        columns={columns}
        rows={data}
        actions={actions}
        conditionalActions={conditionalActions}
      />
    </div>
  );
};

export default ApprovedFiles;
