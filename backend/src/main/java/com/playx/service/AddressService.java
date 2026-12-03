package com.playx.service;

import com.playx.dto.OrderDtos.AddressRequest;
import com.playx.entity.Address;
import com.playx.entity.User;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.AddressRepository;
import com.playx.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    private final AddressRepository addressRepository;
    private final SecurityUtils securityUtils;

    public List<Address> getCurrentUserAddresses() {
        User user = securityUtils.getCurrentUser();
        return addressRepository.findByUserId(user.getId());
    }

    @Transactional
    public Address createAddress(AddressRequest req) {
        User user = securityUtils.getCurrentUser();
        Address address = Address.builder()
                .user(user)
                .fullName(req.getFullName().trim())
                .phone(req.getPhone().trim())
                .street(req.getStreet().trim())
                .city(req.getCity().trim())
                .state(req.getState().trim())
                .postalCode(req.getPostalCode().trim())
                .country(req.getCountry() != null ? req.getCountry() : "India")
                .isDefault(Boolean.TRUE.equals(req.getIsDefault()))
                .build();
        return addressRepository.save(address);
    }

    @Transactional
    public void deleteAddress(Long id) {
        User user = securityUtils.getCurrentUser();
        Address addr = addressRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        if (!addr.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        }
        addressRepository.delete(addr);
    }
}
