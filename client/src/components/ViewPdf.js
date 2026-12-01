import React, { useContext, useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist/build/pdf";
import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert,
  Chip,
  Stack,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ViewSidebarIcon from "@mui/icons-material/ViewSidebar";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import FitScreenIcon from "@mui/icons-material/FitScreen";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import DownloadIcon from "@mui/icons-material/Download";
import StickyNote2Icon from "@mui/icons-material/StickyNote2";
import ForumIcon from "@mui/icons-material/Forum";
import CloseIcon from "@mui/icons-material/Close";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DrawIcon from "@mui/icons-material/Draw";
import RotateRightIcon from "@mui/icons-material/RotateRight";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import { useNotification } from "../context/NotificationContext";
import PdfThumbnail from "./studio/PdfThumbnail";
import PdfPageCanvas from "./studio/PdfPageCanvas";
import StickyNotePopover from "./studio/StickyNotePopover";
import ActivityDrawer from "./studio/ActivityDrawer";
import RemarkDialog from "./RemarkDialog";
import SelectManager from "./SelectManager";

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

const NOTE_COLORS = [
  { label: "Yellow", value: "#fef08a", border: "#eab308" },
  { label: "Green", value: "#bbf7d0", border: "#22c55e" },
  { label: "Blue", value: "#bfdbfe", border: "#3b82f6" },
  { label: "Orange", value: "#fed7aa", border: "#f97316" },
  { label: "Purple", value: "#e9d5ff", border: "#a855f7" },
];

const ViewPdf = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useContext(AuthContext);
  const { notify, confirm } = useNotification();

  const currentUserId =
    user?.id || user?.ID || user?.employeeId || user?.EMPLOYEE_ID;
  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.IS_ADMIN === true ||
    user?.IS_ADMIN === 1 ||
    user?.ROLE === 1;

  // Viewport height tracking to prevent outer window page scroll
  const [viewportHeight, setViewportHeight] = useState("calc(100vh - 65px)");

  // PDF Document states
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfBuffer, setPdfBuffer] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // File metadata & studio states
  const [fileMetadata, setFileMetadata] = useState(null);
  const [notes, setNotes] = useState([]);
  const [comments, setComments] = useState([]);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [isAnnotationMode, setIsAnnotationMode] = useState(false);

  // Active / Selected sticky note popover
  const [selectedNote, setSelectedNote] = useState(null);
  const [popoverAnchor, setPopoverAnchor] = useState(null);
  const [activeNoteId, setActiveNoteId] = useState(null);

  // New Note modal dialog states
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(null);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [newNoteColor, setNewNoteColor] = useState("#fef08a");
  const [savingNote, setSavingNote] = useState(false);

  // Digital Signature & In-Studio Signing states
  const [isSigningMode, setIsSigningMode] = useState(false);
  const [signaturePlacement, setSignaturePlacement] = useState(null);
  const [userSignatureImg, setUserSignatureImg] = useState("");
  const [isSigning, setIsSigning] = useState(false);
  const [remarkDialogOpen, setRemarkDialogOpen] = useState(false);
  const [managerDialogOpen, setManagerDialogOpen] = useState(false);
  const [isModifyingPages, setIsModifyingPages] = useState(false);

  const scrollContainerRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollRafRef = useRef(null);

  // Lock outer window scroll while in Document Studio & compute exact height below navbar
  useEffect(() => {
    const origBodyOverflow = document.body.style.overflow;
    const origHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const updateHeight = () => {
      const navEl =
        document.querySelector("nav") ||
        document.querySelector('[style*="position: sticky"]') ||
        document.querySelector('[style*="position:sticky"]');
      const navHeight = navEl ? navEl.offsetHeight : 65;
      setViewportHeight(`${window.innerHeight - navHeight}px`);
    };

    updateHeight();
    window.addEventListener("resize", updateHeight);

    return () => {
      document.body.style.overflow = origBodyOverflow;
      document.documentElement.style.overflow = origHtmlOverflow;
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  // 1. Fetch PDF binary, File metadata, Sticky notes, and Comments
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch PDF file buffer
      const pdfRes = await axios.get(`${baseURL}/files/getasignedfile/${id}`, {
        responseType: "arraybuffer",
        withCredentials: true,
      });
      setPdfBuffer(pdfRes.data);

      const loadingTask = pdfjsLib.getDocument({ data: pdfRes.data });
      const loadedPdf = await loadingTask.promise;
      setPdfDoc(loadedPdf);
      setNumPages(loadedPdf.numPages);

      // Fetch metadata in parallel
      try {
        const metaRes = await axios.get(`${baseURL}/files/details/${id}`, {
          withCredentials: true,
        });
        if (metaRes.data?.data) {
          setFileMetadata(metaRes.data.data);
        }
      } catch (err) {
        console.warn("Could not fetch extended metadata, using fallback:", err.message);
      }

      // Fetch notes
      try {
        const notesRes = await axios.get(
          `${baseURL}/annotations/notes/file/${id}`,
          { withCredentials: true }
        );
        setNotes(notesRes.data?.data || []);
      } catch (err) {
        console.warn("Notes fetch error:", err.message);
      }

      // Fetch comments
      try {
        const commentsRes = await axios.get(
          `${baseURL}/annotations/comments/file/${id}`,
          { withCredentials: true }
        );
        setComments(commentsRes.data?.data || []);
      } catch (err) {
        console.warn("Comments fetch error:", err.message);
      }

      setLoading(false);
    } catch (err) {
      console.error("Error loading PDF studio:", err);
      setError(err.response?.data?.message || err.message || "Failed to load document");
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Synchronize PDF viewport scroll with Left Thumbnail highlight
  const handleViewportScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    if (scrollRafRef.current) return;

    scrollRafRef.current = requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      if (!container || numPages <= 0) {
        scrollRafRef.current = null;
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const containerCenterY = containerRect.top + containerRect.height / 2;

      let closestPage = 1;
      let minDistance = Infinity;

      for (let p = 1; p <= numPages; p++) {
        const el = document.getElementById(`page-wrapper-${p}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          const pageCenterY = rect.top + rect.height / 2;
          const dist = Math.abs(pageCenterY - containerCenterY);
          if (dist < minDistance) {
            minDistance = dist;
            closestPage = p;
          }
        }
      }

      setCurrentPage((prev) => (prev !== closestPage ? closestPage : prev));
      scrollRafRef.current = null;
    });
  }, [numPages]);

  // Auto-scroll the active thumbnail into view in the left drawer
  useEffect(() => {
    const activeThumb = document.getElementById(`thumbnail-page-${currentPage}`);
    if (activeThumb && leftDrawerOpen) {
      activeThumb.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [currentPage, leftDrawerOpen]);

  // Navigate to specific page in viewport
  const scrollToPage = (pageNumber) => {
    isProgrammaticScrollRef.current = true;
    setCurrentPage(pageNumber);
    const element = document.getElementById(`page-wrapper-${pageNumber}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 600);
  };

  // Zoom controls
  const handleZoomIn = () => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)));
  const handleZoomOut = () => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)));
  const handleResetZoom = () => setScale(1.2);

  // PDF Download
  const handleDownload = () => {
    if (!pdfBuffer) return;
    const blob = new Blob([pdfBuffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileMetadata?.fileName || `document-${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Area Selection on canvas (triggers note creation modal)
  const handleAreaSelected = (selection) => {
    setPendingSelection(selection);
    setNewNoteContent("");
    setIsNoteDialogOpen(true);
  };

  // Save new Sticky Note to backend
  const handleCreateNote = async () => {
    if (!newNoteContent.trim() || !pendingSelection) return;
    setSavingNote(true);
    try {
      const payload = {
        pageNumber: pendingSelection.pageNumber,
        xRatio: pendingSelection.xRatio,
        yRatio: pendingSelection.yRatio,
        widthRatio: pendingSelection.widthRatio,
        heightRatio: pendingSelection.heightRatio,
        content: newNoteContent.trim(),
        color: newNoteColor,
      };

      const res = await axios.post(
        `${baseURL}/annotations/notes/file/${id}`,
        payload,
        { withCredentials: true }
      );

      const createdNote = res.data?.data;
      if (createdNote) {
        setNotes((prev) => [...prev, createdNote]);
        setActiveNoteId(createdNote.id);
      }

      setIsNoteDialogOpen(false);
      setPendingSelection(null);
      setNewNoteContent("");
      setIsAnnotationMode(false);
    } catch (err) {
      console.error("Error creating note:", err);
      notify.error("Failed to save note: " + (err.response?.data?.message || err.message));
    } finally {
      setSavingNote(false);
    }
  };

  // Toggle sticky note status (OPEN <-> RESOLVED)
  const handleToggleNoteStatus = async (noteOrId, currentStatusArg) => {
    const noteId = typeof noteOrId === "object" && noteOrId !== null ? noteOrId.id : noteOrId;
    const currentStatus =
      typeof noteOrId === "object" && noteOrId !== null ? noteOrId.status : currentStatusArg;
    if (!noteId) return;

    try {
      const newStatus = currentStatus === "RESOLVED" ? "OPEN" : "RESOLVED";
      const res = await axios.patch(
        `${baseURL}/annotations/notes/${noteId}`,
        { status: newStatus },
        { withCredentials: true }
      );

      if (res.data?.data) {
        setNotes((prev) =>
          prev.map((n) => (n.id === noteId ? { ...n, status: newStatus } : n))
        );
      }

      if (selectedNote && selectedNote.id === noteId) {
        setSelectedNote((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      console.error("Error updating note status:", err);
      notify.error("Failed to update note status: " + (err.response?.data?.message || err.message));
    }
  };

  // Handle moving / dragging a note pin to another line or position
  const handleNoteMove = async (noteId, { xRatio, yRatio }) => {
    // 1. Optimistically update in state
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, xRatio, yRatio } : n))
    );

    if (selectedNote && selectedNote.id === noteId) {
      setSelectedNote((prev) => ({ ...prev, xRatio, yRatio }));
    }

    // 2. Persist updated position to database
    try {
      await axios.patch(
        `${baseURL}/annotations/notes/${noteId}`,
        { xRatio, yRatio },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Error persisting note position:", err);
    }
  };

  // Delete sticky note
  const handleDeleteNote = async (noteId) => {
    const ok = await confirm({
      title: "Delete Sticky Note",
      message: "Are you sure you want to delete this annotation? This action cannot be undone.",
      confirmText: "Delete",
      severity: "error",
    });
    if (!ok) return;

    try {
      await axios.delete(`${baseURL}/annotations/notes/${noteId}`, {
        withCredentials: true,
      });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (selectedNote?.id === noteId) {
        setSelectedNote(null);
        setPopoverAnchor(null);
      }
      if (activeNoteId === noteId) {
        setActiveNoteId(null);
      }
      notify.success("Sticky note deleted");
    } catch (err) {
      console.error("Error deleting note:", err);
      notify.error("Failed to delete note: " + (err.response?.data?.message || err.message));
    }
  };

  // Note clicked in canvas pin
  const handleNoteClick = (event, note) => {
    setPopoverAnchor(event.currentTarget);
    setSelectedNote(note);
    setActiveNoteId(note.id);
  };

  // Note selected from ActivityDrawer list
  const handleSelectNoteFromDrawer = (note) => {
    setActiveNoteId(note.id);
    scrollToPage(note.pageNumber);
  };

  // Add Comment or Reply
  const handleAddComment = async ({ content, parentCommentId = null, mentionedUserIds = [] }) => {
    try {
      const res = await axios.post(
        `${baseURL}/annotations/comments/file/${id}`,
        { content, parentCommentId, mentionedUserIds },
        { withCredentials: true }
      );

      const newComment = res.data?.data;
      if (newComment) {
        if (parentCommentId) {
          // Nested reply: append under parent
          setComments((prev) =>
            prev.map((c) =>
              c.id === parentCommentId
                ? { ...c, replies: [...(c.replies || []), newComment] }
                : c
            )
          );
        } else {
          // Top-level comment
          setComments((prev) => [newComment, ...prev]);
        }
      }
    } catch (err) {
      console.error("Error creating comment:", err);
      notify.error("Failed to post comment: " + (err.response?.data?.message || err.message));
    }
  };

  // Delete Comment
  const handleDeleteComment = async (commentId) => {
    const ok = await confirm({
      title: "Delete Comment",
      message: "Are you sure you want to delete this comment thread? This action cannot be undone.",
      confirmText: "Delete",
      severity: "error",
    });
    if (!ok) return;

    try {
      await axios.delete(`${baseURL}/annotations/comments/${commentId}`, {
        withCredentials: true,
      });

      // Filter from top-level and nested replies
      setComments((prev) =>
        prev
          .filter((c) => c.id !== commentId)
          .map((c) => ({
            ...c,
            replies: (c.replies || []).filter((r) => r.id !== commentId),
          }))
      );
      notify.success("Comment deleted");
    } catch (err) {
      console.error("Error deleting comment:", err);
      notify.error("Failed to delete comment: " + (err.response?.data?.message || err.message));
    }
  };

  // Signer name resolution
  const signerFullName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : user?.FIRST_NAME
    ? `${user.FIRST_NAME} ${user.LAST_NAME || ""}`.trim()
    : "Authorized Signer";

  // Normalize IDs for bulletproof case-insensitive string matching
  const normCurrentUserId = currentUserId
    ? String(currentUserId).toLowerCase().trim()
    : null;
  const normCreatorId = fileMetadata?.createdById
    ? String(fileMetadata.createdById).toLowerCase().trim()
    : fileMetadata?.CREATED_BY
    ? String(fileMetadata.CREATED_BY).toLowerCase().trim()
    : null;

  const isUploader = Boolean(
    normCurrentUserId && normCreatorId && normCurrentUserId === normCreatorId
  );

  const sigsDone = Number(
    fileMetadata?.signaturesDone || fileMetadata?.SIGNATURES_DONE || 0
  );
  const isDocCompleted = Boolean(
    fileMetadata?.isSignedByAll ||
      fileMetadata?.SIGNED_BY_ALL ||
      fileMetadata?.status === "COMPLETED"
  );

  const isUploaderSigned = Boolean(
    fileMetadata?.signedByUploader ||
      fileMetadata?.SIGNED_BY_UPLOADER ||
      (isUploader && sigsDone >= 1)
  );

  // Check if current user has already signed this document
  const hasUserSignedLog = Boolean(
    fileMetadata?.signatureLogs?.some((log) => {
      const logEmpId = log.employeeId || log.EMPLOYEE_ID;
      return (
        normCurrentUserId &&
        logEmpId &&
        String(logEmpId).toLowerCase().trim() === normCurrentUserId &&
        log.status === "SIGNED"
      );
    })
  );

  const hasAlreadySigned = Boolean(
    (isUploader && isUploaderSigned) || hasUserSignedLog
  );

  // Check if current user is explicitly assigned as the pending signer for this step
  const isPendingSigner = Boolean(
    fileMetadata?.signatureLogs?.some((log) => {
      const logEmpId = log.employeeId || log.EMPLOYEE_ID;
      return (
        normCurrentUserId &&
        logEmpId &&
        String(logEmpId).toLowerCase().trim() === normCurrentUserId &&
        log.status === "PENDING"
      );
    })
  );

  // Is this the uploader waiting to perform their initial signature (Step 1)?
  const isUploaderNeedingToSign = Boolean(
    isUploader && !isUploaderSigned && sigsDone === 0
  );

  // A user can ONLY sign if:
  // 1. The document is not completed.
  // 2. The user has NOT already signed once.
  // 3. The user is either the uploader on initial Step 1, OR the explicitly assigned pending signer!
  const canSign = Boolean(
    !isDocCompleted &&
      !hasAlreadySigned &&
      (isUploaderNeedingToSign || isPendingSigner)
  );

  // Reset signing mode if signing permission changes to false
  useEffect(() => {
    if (!canSign && isSigningMode) {
      setIsSigningMode(false);
      setSignaturePlacement(null);
    }
  }, [canSign, isSigningMode]);

  // Fetch stored signature PNG from server
  const fetchUserSignature = useCallback(async () => {
    try {
      const res = await axios.get(`${baseURL}/digitalsignatures/getSignature`, {
        responseType: "arraybuffer",
        withCredentials: true,
      });
      if (res.status === 200) {
        let binary = "";
        const bytes = new Uint8Array(res.data);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = window.btoa(binary);
        const imgData = `data:image/png;base64,${base64}`;
        setUserSignatureImg(imgData);
        return imgData;
      }
    } catch (err) {
      console.warn("Digital signature not found on server:", err.message);
    }
    return null;
  }, []);

  // Enter signing mode
  const handleStartSigning = async () => {
    if (hasAlreadySigned) {
      notify.warning("You have already signed this document once and cannot sign it again.");
      return;
    }

    let sigImg = userSignatureImg;
    if (!sigImg) {
      sigImg = await fetchUserSignature();
    }

    if (!sigImg) {
      const goToProfile = await confirm({
        title: "Signature Required",
        message:
          "You do not have a digital signature uploaded yet. Would you like to go to your Profile to upload one now?",
        confirmText: "Go to Profile",
        cancelText: "Cancel",
        severity: "primary",
      });
      if (goToProfile) {
        navigate("/profile");
      }
      return;
    }

    setIsSigningMode(true);
    setIsAnnotationMode(false);
    setSignaturePlacement({
      pageNumber: currentPage || 1,
      xRatio: 0.65,
      yRatio: 0.8,
      widthRatio: 0.22,
      heightRatio: 0.1,
    });
  };

  const handleCancelSigning = () => {
    setIsSigningMode(false);
    setSignaturePlacement(null);
  };

  const handleSignaturePlace = ({ pageNumber: targetPage, xRatio, yRatio }) => {
    setSignaturePlacement((prev) => ({
      pageNumber: targetPage,
      xRatio,
      yRatio,
      widthRatio: prev?.widthRatio || 0.22,
      heightRatio: prev?.heightRatio || 0.1,
    }));
  };

  const handleSignatureMove = ({ pageNumber: targetPage, xRatio, yRatio }) => {
    setSignaturePlacement((prev) => ({
      ...prev,
      pageNumber: targetPage,
      xRatio,
      yRatio,
    }));
  };

  const handleConfirmSigning = () => {
    const sigDone = fileMetadata?.signaturesDone ?? 0;
    const sigReq = fileMetadata?.signaturesRequired ?? 1;

    // If multiple signatures required in ladder, forward to next manager
    if (sigReq > sigDone + 1) {
      setManagerDialogOpen(true);
    } else {
      executeSignSubmission();
    }
  };

  const executeSignSubmission = async (selectedManagerId = null) => {
    setIsSigning(true);
    try {
      const payload = {
        pageNumber: signaturePlacement?.pageNumber || currentPage || 1,
        xRatio: signaturePlacement?.xRatio ?? 0.65,
        yRatio: signaturePlacement?.yRatio ?? 0.8,
        widthRatio: signaturePlacement?.widthRatio ?? 0.22,
        heightRatio: signaturePlacement?.heightRatio ?? 0.1,
      };

      if (selectedManagerId) {
        payload.sendTo = selectedManagerId;
      }

      await axios.patch(`${baseURL}/files/${id}`, payload, {
        withCredentials: true,
      });

      setIsSigningMode(false);
      setSignaturePlacement(null);
      setManagerDialogOpen(false);
      await fetchData();
      notify.success("Document signed and stamped successfully!", "Success");
    } catch (err) {
      console.error("Signing failed:", err);
      notify.error(
        "Failed to sign document: " +
          (err.response?.data?.message || err.message),
        "Signing Error"
      );
    } finally {
      setIsSigning(false);
    }
  };

  const handleDeclineSubmit = async (remarks) => {
    try {
      await axios.patch(
        `${baseURL}/files/declinefile/${id}`,
        { remarks },
        { withCredentials: true }
      );
      setRemarkDialogOpen(false);
      await fetchData();
      notify.info("Document returned / declined.", "Document Declined");
    } catch (err) {
      console.error("Decline error:", err);
      notify.error(
        "Failed to decline document: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  // Rotate Page (90 degrees clockwise)
  const handleRotatePage = async (pageNum) => {
    setIsModifyingPages(true);
    try {
      await axios.patch(
        `${baseURL}/files/pages/${id}`,
        { rotations: { [pageNum]: 90 } },
        { withCredentials: true }
      );
      await fetchData();
      notify.success(`Page ${pageNum} rotated 90° clockwise.`);
    } catch (err) {
      console.error("Rotate page failed:", err);
      notify.error("Failed to rotate page: " + (err.response?.data?.message || err.message));
    } finally {
      setIsModifyingPages(false);
    }
  };

  // Reorder Page (Move Up or Down)
  const handleMovePage = async (pageNum, direction) => {
    const fromIndex = pageNum - 1;
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= numPages) return;

    const newOrder = Array.from({ length: numPages }, (_, i) => i + 1);
    const temp = newOrder[fromIndex];
    newOrder[fromIndex] = newOrder[toIndex];
    newOrder[toIndex] = temp;

    setIsModifyingPages(true);
    try {
      await axios.patch(
        `${baseURL}/files/pages/${id}`,
        { pageOrder: newOrder },
        { withCredentials: true }
      );
      await fetchData();
      scrollToPage(toIndex + 1);
      notify.success(`Page ${pageNum} moved ${direction}.`);
    } catch (err) {
      console.error("Move page failed:", err);
      notify.error("Failed to reorder page: " + (err.response?.data?.message || err.message));
    } finally {
      setIsModifyingPages(false);
    }
  };

  // Delete Page
  const handleDeletePage = async (pageNum) => {
    if (numPages <= 1) {
      notify.warning("Cannot delete the only page of a document.");
      return;
    }

    const ok = await confirm({
      title: "Delete Page",
      message: `Are you sure you want to permanently delete Page ${pageNum} from this document?`,
      confirmText: "Delete Page",
      severity: "error",
    });
    if (!ok) return;

    setIsModifyingPages(true);
    try {
      await axios.patch(
        `${baseURL}/files/pages/${id}`,
        { deletedPages: [pageNum] },
        { withCredentials: true }
      );
      await fetchData();
      scrollToPage(Math.max(1, pageNum - 1));
      notify.success(`Page ${pageNum} deleted successfully.`);
    } catch (err) {
      console.error("Delete page failed:", err);
      notify.error("Failed to delete page: " + (err.response?.data?.message || err.message));
    } finally {
      setIsModifyingPages(false);
    }
  };

  if (!isAuthenticated) {
    navigate("/login", { replace: true });
    return null;
  }

  if (loading) {
    return (
      <Box
        sx={{
          height: viewportHeight,
          maxHeight: viewportHeight,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f8fafc",
          gap: 2,
        }}
      >
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary">
          Loading Document Studio...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 4, maxWidth: 600, mx: "auto", mt: 6 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
      </Box>
    );
  }

  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: viewportHeight,
        maxHeight: viewportHeight,
        width: "100%",
        overflow: "hidden",
        backgroundColor: "#f1f5f9",
      }}
    >
      {/* ============================================================== */}
      {/* TOP STUDIO TOOLBAR                                             */}
      {/* ============================================================== */}
      <Box
        sx={{
          height: 56,
          flexShrink: 0,
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          zIndex: 10,
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        {/* Left: Back button, Thumbnails toggle, Document Info */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 260 }}>
          <Tooltip title="Back">
            <IconButton size="small" onClick={() => navigate(-1)}>
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={leftDrawerOpen ? "Hide Thumbnails" : "Show Thumbnails"}>
            <IconButton
              size="small"
              color={leftDrawerOpen ? "primary" : "default"}
              onClick={() => setLeftDrawerOpen(!leftDrawerOpen)}
            >
              <ViewSidebarIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Box sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ maxWidth: 220 }}>
              {fileMetadata?.fileName || "Document"}
            </Typography>
            {fileMetadata?.voucherName && (
              <Chip
                label={fileMetadata.voucherName}
                size="small"
                variant="outlined"
                sx={{ height: 18, fontSize: "10px", mt: 0.2 }}
              />
            )}
          </Box>
        </Box>

        {/* Center: Page Navigation & Zoom controls */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Tooltip title="Previous Page">
            <span>
              <IconButton
                size="small"
                disabled={currentPage <= 1}
                onClick={() => scrollToPage(currentPage - 1)}
              >
                <NavigateBeforeIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Typography variant="body2" sx={{ minWidth: 80, textAlign: "center", fontWeight: 600 }}>
            {currentPage} / {numPages}
          </Typography>

          <Tooltip title="Next Page">
            <span>
              <IconButton
                size="small"
                disabled={currentPage >= numPages}
                onClick={() => scrollToPage(currentPage + 1)}
              >
                <NavigateNextIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Box sx={{ height: 24, width: 1, backgroundColor: "#cbd5e1", mx: 1 }} />

          <Tooltip title="Zoom Out">
            <span>
              <IconButton size="small" disabled={scale <= 0.6} onClick={handleZoomOut}>
                <ZoomOutIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Typography variant="caption" sx={{ minWidth: 44, textAlign: "center", fontWeight: 600 }}>
            {Math.round(scale * 100)}%
          </Typography>

          <Tooltip title="Zoom In">
            <span>
              <IconButton size="small" disabled={scale >= 2.5} onClick={handleZoomIn}>
                <ZoomInIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Reset Zoom">
            <IconButton size="small" onClick={handleResetZoom}>
              <FitScreenIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Box sx={{ height: 24, width: 1, backgroundColor: "#cbd5e1", mx: 0.5 }} />

          <Tooltip title={`Rotate Current Page ${currentPage} (90° Clockwise)`}>
            <span>
              <IconButton
                size="small"
                disabled={isModifyingPages}
                onClick={() => handleRotatePage(currentPage)}
              >
                <RotateRightIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* Right: Sign Document, Annotation Toggle, Download, Activity Drawer Toggle */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          {isSigningMode ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Chip
                icon={<DrawIcon sx={{ fontSize: 14 }} />}
                label={`Placing on Page ${signaturePlacement?.pageNumber || currentPage}`}
                color="primary"
                size="small"
                sx={{ fontWeight: 600 }}
              />
              <Button
                size="small"
                variant="contained"
                color="success"
                startIcon={<CheckCircleIcon />}
                onClick={handleConfirmSigning}
                disabled={isSigning}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                {isSigning ? "Signing..." : "Confirm & Sign"}
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={handleCancelSigning}
                disabled={isSigning}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Cancel
              </Button>
            </Box>
          ) : (
            <>
              {canSign && (
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<AssignmentTurnedInIcon />}
                  onClick={handleStartSigning}
                  sx={{
                    textTransform: "none",
                    fontWeight: 700,
                    backgroundColor: "#10b981",
                    color: "#ffffff",
                    "&:hover": { backgroundColor: "#059669" },
                  }}
                >
                  Sign Document
                </Button>
              )}

              <Button
                size="small"
                variant={isAnnotationMode ? "contained" : "outlined"}
                color={isAnnotationMode ? "warning" : "primary"}
                startIcon={<StickyNote2Icon />}
                onClick={() => setIsAnnotationMode(!isAnnotationMode)}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                {isAnnotationMode ? "Drawing Note..." : "Add Note"}
              </Button>
            </>
          )}

          <Tooltip title="Download PDF">
            <IconButton size="small" color="primary" onClick={handleDownload}>
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={rightDrawerOpen ? "Hide Activity Panel" : "Show Activity Panel"}>
            <IconButton
              size="small"
              color={rightDrawerOpen ? "primary" : "default"}
              onClick={() => setRightDrawerOpen(!rightDrawerOpen)}
            >
              <ForumIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ============================================================== */}
      {/* 3-PANE WORKSPACE BODY (ZERO OUTER PAGE SCROLL)                 */}
      {/* ============================================================== */}
      <Box sx={{ flex: 1, minHeight: 0, display: "flex", overflow: "hidden", position: "relative" }}>
        {/* LEFT PANE: THUMBNAILS DRAWER (INDEPENDENT VERTICAL SCROLL) */}
        {leftDrawerOpen && (
          <Box
            sx={{
              width: 160,
              height: "100%",
              maxHeight: "100%",
              backgroundColor: "#f8fafc",
              borderRight: "1px solid #e2e8f0",
              overflowY: "auto",
              overflowX: "hidden",
              p: 1.5,
              flexShrink: 0,
            }}
          >
            <Typography
              variant="caption"
              fontWeight={700}
              color="text.secondary"
              sx={{ textTransform: "uppercase", letterSpacing: 0.5, mb: 1, display: "block" }}
            >
              Thumbnails
            </Typography>
            {pageNumbers.map((pageNum) => {
              const noteCount = notes.filter((n) => n.pageNumber === pageNum).length;
              return (
                <PdfThumbnail
                  key={`${pageNum}-${numPages}`}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  totalPages={numPages}
                  isActive={currentPage === pageNum}
                  noteCount={noteCount}
                  onClick={() => scrollToPage(pageNum)}
                  onRotatePage={handleRotatePage}
                  onMovePage={handleMovePage}
                  onDeletePage={handleDeletePage}
                  isModifying={isModifyingPages}
                />
              );
            })}
          </Box>
        )}

        {/* CENTER PANE: DOCUMENT VIEWPORT (INDEPENDENT SCROLL) */}
        <Box
          ref={scrollContainerRef}
          onScroll={handleViewportScroll}
          sx={{
            flex: 1,
            height: "100%",
            maxHeight: "100%",
            overflowY: "auto",
            overflowX: "auto",
            backgroundColor: "#525659",
            p: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {pageNumbers.map((pageNum) => (
            <Box
              key={pageNum}
              id={`page-wrapper-${pageNum}`}
              sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}
            >
              <PdfPageCanvas
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                scale={scale}
                isAnnotationMode={isAnnotationMode}
                isSigningMode={isSigningMode}
                signaturePlacement={signaturePlacement}
                onSignaturePlace={handleSignaturePlace}
                onSignatureMove={handleSignatureMove}
                userSignatureImg={userSignatureImg}
                signerName={signerFullName}
                notes={notes}
                activeNoteId={activeNoteId}
                onAreaSelected={handleAreaSelected}
                onNoteClick={handleNoteClick}
                onNoteMove={handleNoteMove}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
              />
            </Box>
          ))}
        </Box>

        {/* RIGHT PANE: ACTIVITY & NOTES DRAWER (INDEPENDENT SCROLL) */}
        {rightDrawerOpen && (
          <Box
            sx={{
              width: 340,
              height: "100%",
              maxHeight: "100%",
              borderLeft: "1px solid #e2e8f0",
              flexShrink: 0,
              backgroundColor: "#ffffff",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <ActivityDrawer
              notes={notes}
              comments={comments}
              fileMetadata={fileMetadata}
              activeNoteId={activeNoteId}
              onToggleNoteStatus={handleToggleNoteStatus}
              onDeleteNote={handleDeleteNote}
              onSelectNote={handleSelectNoteFromDrawer}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              canSign={canSign}
              hasAlreadySigned={hasAlreadySigned}
              isSigningMode={isSigningMode}
              onStartSigning={handleStartSigning}
              onDecline={() => setRemarkDialogOpen(true)}
            />
          </Box>
        )}
      </Box>

      {/* ============================================================== */}
      {/* STICKY NOTE POPOVER (WHEN CLICKING A PIN)                     */}
      {/* ============================================================== */}
      <StickyNotePopover
        anchorEl={popoverAnchor}
        note={selectedNote}
        onClose={() => {
          setPopoverAnchor(null);
          setSelectedNote(null);
        }}
        onToggleStatus={handleToggleNoteStatus}
        onDelete={handleDeleteNote}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
      />

      {/* ============================================================== */}
      {/* NEW STICKY NOTE MODAL DIALOG                                  */}
      {/* ============================================================== */}
      <Dialog
        open={isNoteDialogOpen}
        onClose={() => {
          setIsNoteDialogOpen(false);
          setPendingSelection(null);
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <StickyNote2Icon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Add Sticky Note
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={() => {
              setIsNoteDialogOpen(false);
              setPendingSelection(null);
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Target: Page {pendingSelection?.pageNumber || currentPage}
          </Typography>

          {/* Color Selector */}
          <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 600 }}>
            Note Color
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            {NOTE_COLORS.map((col) => (
              <Box
                key={col.value}
                onClick={() => setNewNoteColor(col.value)}
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  backgroundColor: col.value,
                  border: newNoteColor === col.value ? `3px solid ${col.border}` : "1px solid #cbd5e1",
                  cursor: "pointer",
                  transition: "transform 0.15s ease",
                  transform: newNoteColor === col.value ? "scale(1.15)" : "scale(1)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                }}
              />
            ))}
          </Stack>

          {/* Note Content Text Field */}
          <TextField
            autoFocus
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            placeholder="Type your feedback, questions, or revision requests..."
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => {
              setIsNoteDialogOpen(false);
              setPendingSelection(null);
            }}
            disabled={savingNote}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateNote}
            disabled={!newNoteContent.trim() || savingNote}
          >
            {savingNote ? "Saving..." : "Add Note"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DECLINE REMARK DIALOG */}
      <RemarkDialog
        open={remarkDialogOpen}
        handleClose={() => setRemarkDialogOpen(false)}
        handleSubmit={handleDeclineSubmit}
      />

      {/* SELECT NEXT MANAGER DIALOG (FOR MULTI-STEP LADDER APPROVALS) */}
      {fileMetadata && (
        <SelectManager
          open={managerDialogOpen}
          handleClose={() => setManagerDialogOpen(false)}
          handleSubmit={(selectedMgr) => executeSignSubmission(selectedMgr)}
          managerData={fileMetadata}
        />
      )}
    </Box>
  );
};

export default ViewPdf;
