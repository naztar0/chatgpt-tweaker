/**
 * Copyright (c) 2025 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

interface UserEditableContextContent {
  content_type: 'user_editable_context';
  user_profile: string;
  user_instructions: string;
}

interface ModelEditableContextContent {
  content_type: 'model_editable_context';
  model_set_context: string;
  repository: any;
  repo_summary: any;
  structured_context: any;
}

interface TextContent {
  content_type: 'text';
  parts: string[];
}

interface CodeContent {
  content_type: 'code';
  language: 'json';
  response_format_name: any;
  text: string;
}

interface MultimodalTextContent {
  content_type: 'multimodal_text';
  parts: {
    content_type: string;
    asset_pointer: string;
    size_bytes: string;
    width: number;
    height: number;
    fovea: any;
    metadata: any;
  }[];
}

interface UserContextMetadata {
  is_visually_hidden_from_conversation: boolean;
  user_context_message_data: {
    about_model_message: string;
  };
  is_user_system_message: boolean;
}

interface TextMetadata {
  finish_details: {
    type: string;
    stop_tokens: number[];
  };
  is_complete: boolean;
  citations: any[];
  content_references: any[];
  message_type: string | null;
  model_slug: string;
  default_model_slug: string;
  parent_id: string;
  request_id: string;
  timestamp_: string;
  model_switcher_deny: string[];
}

interface MultimodalTextMetadata {
  image_gen_title: string;
  citations: any[];
  content_references: any[];
  message_type: string | null;
  model_slug: string;
  default_model_slug: string;
  parent_id: string;
  request_id: string;
  timestamp_: string;
}

interface NodeMessage {
  id: string;
  author: {
    role: 'user' | 'assistant' | 'tool' | 'system';
    name: string | null;
    metadata: Record<string, any>;
  };
  create_time: number | null;
  update_time: number | null;
  content: UserEditableContextContent | ModelEditableContextContent | TextContent | MultimodalTextContent | CodeContent;
  status: string;
  end_turn: boolean | null;
  weight: number;
  metadata: UserContextMetadata & TextMetadata & MultimodalTextMetadata;
  recipient: string;
  channel: string | null;
}

interface MappingNode {
  id: string;
  message: NodeMessage;
  parent: string | null;
  children: string[];
}

interface Conversation {
  title: string;
  create_time: number;
  update_time: number;
  mapping: Record<string, MappingNode>;
  moderation_results: any[];
  current_node: string;
  plugin_ids: string[] | null;
  conversation_id: string;
  conversation_template_id: string | null;
  gizmo_id: string | null;
  gizmo_type: string | null;
  is_archived: boolean;
  is_starred: boolean | null;
  safe_urls: string[];
  blocked_urls: string[];
  default_model_slug: string;
  conversation_origin: string | null;
  voice: any;
  async_status: any;
  disabled_tool_ids: string[];
  is_do_not_remember: boolean;
  memory_scope: string;
  sugar_item_id: string | null;
  sugar_item_visible: boolean;
  is_study_mode: boolean;
}

interface ImageRequest {
  referenced_image_ids: string[];
  prompt: string;
  size: `${number}x${number}`;
}
