import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface ModalState {
  activeModal: string | null;
  postId: string | null;
  userId: string | null;
  commentId?: string | null;
  commentOwnerId?: string | null;
  ownerId?: string | null;
  parentModal?: string | null;
  conversationId?: string | null;
}

const initialState: ModalState = {
  activeModal: null,
  postId: null,
  userId: null,
};

const modalSlice = createSlice({
  name: "modal",
  initialState,
  reducers: {
    openPostModal(state, action: PayloadAction<string>) {
      state.activeModal = "post";
      state.postId = action.payload;
    },
    openSearch(state) {
      state.activeModal = "search";
    },
    openNewMessageModal(state) {
      state.activeModal = "new-message";
    },
    openCreateModal(state) {
      state.activeModal = "create";
    },
    openFollowersModal(state, action: PayloadAction<string>) {
      state.activeModal = "followers";
      state.userId = action.payload;
    },
    openFollowingModal(state, action: PayloadAction<string>) {
      state.activeModal = "following";
      state.userId = action.payload;
    },
    openCommentOptionsModal(
      state,
      action: PayloadAction<{
        commentId: string;
        ownerId: string;
        postId: string;
      }>
    ) {
      state.activeModal = "comment-options";
      state.commentId = action.payload.commentId;
      state.commentOwnerId = action.payload.ownerId;
      state.postId = action.payload.postId;
      state.parentModal = "post";
    },
    openPostOptionsModal(
      state,
      action: PayloadAction<{
        ownerId: string;
        postId: string;
        parentModal?: string | null;
      }>
    ) {
      state.activeModal = "post-options";
      state.ownerId = action.payload.ownerId;
      state.postId = action.payload.postId;
      state.parentModal = action.payload.parentModal ?? null;
    },
    openEditCommentModal(
      state,
      action: PayloadAction<{ postId: string; commentId: string }>
    ) {
      state.activeModal = "edit-comment";
      state.postId = action.payload.postId;
      state.commentId = action.payload.commentId;
      state.parentModal = "post";
    },
    openEditPostModal(state, action: PayloadAction<{ postId: string }>) {
      state.activeModal = "edit-post";
      state.postId = action.payload.postId;
      state.parentModal = "post";
    },
    openChatListModal(state) {
      state.activeModal = "chat-list";
    },
    openMiniChat(state, action: PayloadAction<string>) {
      state.activeModal = "chat-mini";
      state.conversationId = action.payload;
    },
    closeChatModals(state) {
      if (
        state.activeModal === "chat-list" ||
        state.activeModal === "chat-mini"
      ) {
        state.activeModal = null;
      }
      state.conversationId = null;
    },
    backToChatList(state) {
      state.activeModal = "chat-list";
      state.conversationId = null;
    },
    closeModal(state) {
      if (
        state.activeModal === "comment-options" ||
        state.activeModal === "edit-comment" ||
        state.activeModal === "edit-post" ||
        state.activeModal === "post-options"
      ) {
        state.activeModal = state.parentModal ?? null;
        state.parentModal = null;
        return;
      }
      state.activeModal = null;
      state.postId = null;
      state.userId = null;
      state.parentModal = null;
    },
  },
});

export const {
  openPostModal,
  openSearch,
  openNewMessageModal,
  openCreateModal,
  openFollowersModal,
  openFollowingModal,
  openCommentOptionsModal,
  openPostOptionsModal,
  openEditCommentModal,
  openEditPostModal,
  openChatListModal,
  openMiniChat,
  backToChatList,
  closeChatModals,
  closeModal,
} = modalSlice.actions;

export default modalSlice.reducer;
