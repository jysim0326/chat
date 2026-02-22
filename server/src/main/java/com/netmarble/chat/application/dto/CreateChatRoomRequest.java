package com.netmarble.chat.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 채팅방 생성 요청 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class CreateChatRoomRequest {

    @NotBlank(message = "채팅방 이름은 필수입니다.")
    @Size(min = 2, max = 100, message = "채팅방 이름은 2자 이상 100자 이하여야 합니다.")
    private String name;

    @Size(max = 500, message = "채팅방 설명은 500자 이하여야 합니다.")
    private String description;

    @NotNull(message = "생성자 ID는 필수입니다.")
    private Long creatorId;
}
